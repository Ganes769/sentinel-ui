import { latestDiscoveries } from '@/lib/discoveries'
import {
  formatRelative,
  formatSourceName,
  formatTimestamp,
  titleCaseStatus,
} from '@/lib/format'
import type {
  ActivityResponse,
  AgentStatusResponse,
  DiscoveriesResponse,
  LiveDiscovery,
  ThemesResponse,
} from '@/services/api'

export type ChatRole = 'user' | 'assistant'

export type ChatLink = {
  label: string
  href?: string
  discoveryId?: number
}

export type ChatMessage = {
  id: string
  role: ChatRole
  text: string
  time: string
  links?: ChatLink[]
}

export type ChatContext = {
  agent: AgentStatusResponse | null
  discoveries: DiscoveriesResponse | null
  themes: ThemesResponse | null
  activity: ActivityResponse | null
}

export const chatSuggestions = [
  'What is Sentinel watching right now?',
  'Summarize the latest discoveries',
  'Show high importance items',
  'How did the last run go?',
  'List active themes',
]

function nowLabel() {
  return 'Just now'
}

function discoveryLinks(items: LiveDiscovery[], limit = 4): ChatLink[] {
  return items.slice(0, limit).map((item) => ({
    label: item.title,
    discoveryId: item.id,
    href: item.url,
  }))
}

function topDiscoveries(data: DiscoveriesResponse | null, limit = 4) {
  return latestDiscoveries(data?.discoveries ?? [], limit)
}

function matchDiscovery(query: string, data: DiscoveriesResponse | null) {
  const q = query.toLowerCase()
  return (data?.discoveries ?? []).find((item) => {
    const haystack = `${item.title} ${item.summary} ${item.source_name} ${item.category}`.toLowerCase()
    return q.split(/\s+/).filter((part) => part.length > 3).some((part) => haystack.includes(part))
  })
}

export function createAssistantMessage(text: string, links?: ChatLink[]): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role: 'assistant',
    text,
    time: nowLabel(),
    links,
  }
}

export function createUserMessage(text: string): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role: 'user',
    text,
    time: nowLabel(),
  }
}

export function welcomeMessage(context: ChatContext): ChatMessage {
  const count = context.discoveries?.count ?? 0
  const status = context.agent?.agent_status ?? 'unknown'
  return createAssistantMessage(
    `I am Sentinel. Right now the agent is ${status}, and I am holding ${count} discoveries from OpenAI news, arXiv, and GitHub. Ask for a brief, high-importance items, themes, or the last run.`,
  )
}

export function replyToSentinel(input: string, context: ChatContext): ChatMessage {
  const text = input.trim()
  const lower = text.toLowerCase()
  const discoveries = context.discoveries?.discoveries ?? []
  const high = discoveries.filter((item) => item.importance === 'high')
  const run = context.agent?.last_run ?? null
  const themes = context.themes?.themes ?? []
  const events = context.activity?.events ?? []

  if (/^(hi|hello|hey|good (morning|afternoon|evening))\b/.test(lower)) {
    return createAssistantMessage(
      `Hello. Agent is ${context.agent?.agent_status ?? 'unreachable'}. I have ${context.discoveries?.count ?? 0} discoveries ready. What should we look at?`,
    )
  }

  if (/(help|what can you|commands|how do i)/.test(lower)) {
    return createAssistantMessage(
      'I can summarize the feed, list high-importance discoveries, explain the last run, show themes, or walk through recent activity. There is no remote chat API yet, so answers stay grounded in the live monitor data on this page.',
    )
  }

  if (/(status|running|agent|health)/.test(lower) || /(last run|latest run|how did .+ run)/.test(lower)) {
    if (!context.agent) {
      return createAssistantMessage('I cannot reach the agent status endpoint right now.')
    }
    if (!run) {
      return createAssistantMessage(
        `Agent status is ${context.agent.agent_status}. No agent_runs row is available yet for fetched / new / saved stats.`,
      )
    }
    return createAssistantMessage(
      [
        `Agent is ${context.agent.agent_status}.`,
        `Run ${run.id} finished with status ${titleCaseStatus(run.status)}.`,
        `Fetched ${run.fetched}, new items ${run.new_items}, saved ${run.saved}.`,
        run.error ? `Error: ${run.error}` : 'No run error recorded.',
        `Started ${formatTimestamp(run.started_at)}, finished ${formatTimestamp(run.finished_at)}.`,
      ].join(' '),
    )
  }

  if (/(theme)/.test(lower)) {
    if (themes.length === 0) {
      return createAssistantMessage('No themes are loaded yet.')
    }
    return createAssistantMessage(
      `Active themes (${themes.length}): ${themes.map((theme) => theme.name).join(', ')}. Discoveries use these ids when the monitor matches a story.`,
    )
  }

  if (/(activit|event stream|what happened|what.*(doing|done))/.test(lower)) {
    if (events.length === 0) {
      return createAssistantMessage('The activity stream is empty right now.', [
        { label: 'Open Live Activity', href: '/activity' },
      ])
    }
    const lines = events.slice(0, 4).map((event) => `• ${event.message} (${formatRelative(event.timestamp)})`)
    return createAssistantMessage(
      `Recent activity (${events.length} events):\n${lines.join('\n')}`,
      [{ label: 'Open Live Activity', href: '/activity' }],
    )
  }

  if (/(source)/.test(lower)) {
    const sources = new Map<string, number>()
    for (const item of discoveries) {
      sources.set(item.source_name, (sources.get(item.source_name) ?? 0) + 1)
    }
    const summary =
      sources.size === 0
        ? 'No discovery sources yet.'
        : [...sources.entries()]
            .map(([name, count]) => `${formatSourceName(name)} (${count})`)
            .join(', ')
    return createAssistantMessage(
      `Live discovery sources: ${summary}. You can enable or disable watches on the Sources page. Backend source toggles are not available yet.`,
      [{ label: 'Open Sources', href: '/sources' }],
    )
  }

  if (/(high|critical|important|alert)/.test(lower)) {
    if (high.length === 0) {
      return createAssistantMessage('No high-importance discoveries in the current feed.')
    }
    const lines = high.slice(0, 5).map((item) => `• ${item.title}`)
    return createAssistantMessage(
      `High importance (${high.length}):\n${lines.join('\n')}`,
      [
        ...discoveryLinks(high, 5),
        { label: 'Open high-importance feed', href: '/feed?importance=high' },
      ],
    )
  }

  if (/(arxiv)/.test(lower)) {
    const items = discoveries.filter((item) => item.source_name.toLowerCase() === 'arxiv')
    if (items.length === 0) {
      return createAssistantMessage('No arXiv discoveries in the current feed yet.')
    }
    return createAssistantMessage(
      `arXiv discoveries (${items.length}). Latest: ${items[0].title}.`,
      discoveryLinks(items),
    )
  }

  if (/(openai)/.test(lower)) {
    const items = discoveries.filter((item) => item.source_name.toLowerCase().includes('openai'))
    if (items.length === 0) {
      return createAssistantMessage('No OpenAI news discoveries in the current feed yet.')
    }
    return createAssistantMessage(
      `OpenAI news discoveries (${items.length}). Latest: ${items[0].title}.`,
      discoveryLinks(items),
    )
  }

  if (/(summar|brief|latest|what.?s new|discover|feed|watching)/.test(lower)) {
    const latest = topDiscoveries(context.discoveries, 4)
    if (latest.length === 0) {
      return createAssistantMessage('The feed is empty. The monitor has not saved discoveries yet.')
    }
    const lines = latest.map(
      (item) =>
        `• ${item.title} (${formatSourceName(item.source_name)}, ${item.importance}, ${formatRelative(item.published_at)})`,
    )
    return createAssistantMessage(
      `Latest discoveries (${context.discoveries?.count ?? latest.length} total):\n${lines.join('\n')}`,
      [...discoveryLinks(latest), { label: 'Open Intelligence Feed', href: '/feed' }],
    )
  }

  const matched = matchDiscovery(text, context.discoveries)
  if (matched) {
    return createAssistantMessage(
      [
        `Matched discovery: ${matched.title}.`,
        matched.summary,
        `Importance ${matched.importance}, relevance ${Math.round(matched.relevance_score * 100)}%, source ${formatSourceName(matched.source_name)}.`,
        matched.why_it_matters,
      ].join('\n\n'),
      [
        { label: 'Open discovery', discoveryId: matched.id },
        { label: 'Open source', href: matched.url },
      ],
    )
  }

  if (/(watch|ignore|prepare|focus|monitor|remember|instruction)/.test(lower)) {
    return createAssistantMessage(
      `Noted: "${text}". I saved that in this chat. Sending instructions into the Celery agent is coming soon, so for now I will treat it as guidance while we review the live feed together.`,
      [{ label: 'Review feed', href: '/feed' }],
    )
  }

  const latest = topDiscoveries(context.discoveries, 2)
  return createAssistantMessage(
    [
      `I heard: "${text}".`,
      `I do not have a remote chat model endpoint yet, so I answer from the live monitor.`,
      `Agent is ${context.agent?.agent_status ?? 'unreachable'} with ${context.discoveries?.count ?? 0} discoveries.`,
      latest[0] ? `Most recent item: ${latest[0].title}.` : 'No discoveries loaded yet.',
      'Try asking for a summary, high importance items, themes, or the last run.',
    ].join(' '),
    latest.length > 0
      ? [...discoveryLinks(latest, 2), { label: 'Open feed', href: '/feed' }]
      : [{ label: 'Open feed', href: '/feed' }],
  )
}
