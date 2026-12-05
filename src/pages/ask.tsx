import { motion, useReducedMotion } from 'framer-motion'
import { ChevronDown, ExternalLink, MessageSquarePlus, Send } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Markdown } from '@/components/ask/markdown'
import { SourceBadge } from '@/components/intelligence/source-badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatMatch } from '@/lib/format'
import { cn } from '@/lib/utils'
import { apiDetailMessage, sendChat, type ChatHistoryTurn, type ChatSource } from '@/services/api'

/** How many previous messages go along with each question. */
const HISTORY_TURNS = 6

const EXAMPLE_QUESTIONS = [
  'What has OpenAI announced about security?',
  'Any new AI agent research this week?',
  'Help me plan my day: gym, 3 hours of study, groceries.',
  'Give me a quick, healthy breakfast idea.',
]

const RANGE_OPTIONS = [
  { label: '7 days', value: 7 },
  { label: '30 days', value: 30 },
  { label: 'All time', value: null },
] as const
type SinceDays = (typeof RANGE_OPTIONS)[number]['value']

type UserMessage = { id: string; role: 'user'; content: string }
type AssistantMessage = { id: string; role: 'assistant'; content: string; sources: ChatSource[] }
type Message = UserMessage | AssistantMessage

type FailedRequest = { message: string; question: string; history: ChatHistoryTurn[] }

export function AskPage() {
  const reduceMotion = useReducedMotion()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [sinceDays, setSinceDays] = useState<SinceDays>(null)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<FailedRequest | null>(null)

  // State updates are async, so a ref is what actually stops a double Enter
  // from sending the same question twice.
  const inFlight = useRef<AbortController | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => () => inFlight.current?.abort(), [])

  useEffect(() => {
    if (messages.length === 0 && !pending) return
    bottomRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'end' })
  }, [messages, pending, failure, reduceMotion])

  const request = useCallback(
    (question: string, history: ChatHistoryTurn[]) => {
      if (inFlight.current) return
      const controller = new AbortController()
      inFlight.current = controller
      setPending(true)
      setFailure(null)
      sendChat({ question, history, since_days: sinceDays }, { signal: controller.signal })
        .then((response) => {
          if (controller.signal.aborted) return
          setMessages((current) => [
            ...current,
            {
              id: crypto.randomUUID(),
              role: 'assistant',
              content: response.answer,
              sources: response.sources ?? [],
            },
          ])
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return
          setFailure({ message: apiDetailMessage(error), question, history })
        })
        .finally(() => {
          if (inFlight.current !== controller) return
          inFlight.current = null
          setPending(false)
          inputRef.current?.focus()
        })
    },
    [sinceDays],
  )

  function ask(value: string) {
    const question = value.trim()
    if (!question || inFlight.current) return
    const history: ChatHistoryTurn[] = messages
      .slice(-HISTORY_TURNS)
      .map(({ role, content }) => ({ role, content }))
    setMessages((current) => [...current, { id: crypto.randomUUID(), role: 'user', content: question }])
    setInput('')
    request(question, history)
  }

  function newChat() {
    inFlight.current?.abort()
    inFlight.current = null
    setPending(false)
    setFailure(null)
    setMessages([])
    setInput('')
    inputRef.current?.focus()
  }

  const empty = messages.length === 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="flex min-h-[calc(100svh-9rem)] flex-col"
    >
      <header className="mb-5 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-[clamp(24px,3vw,32px)] font-semibold tracking-[-0.03em]">Ask Sentinel</h1>
          <p className="mt-1.5 max-w-xl text-[13px] leading-6 text-muted">
            Ask anything, from everyday questions to the AI news Sentinel tracks. Answers based on what it has read cite numbered sources.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Search window" className="flex border border-line">
            {RANGE_OPTIONS.map((option) => (
              <button
                key={option.label}
                type="button"
                aria-pressed={sinceDays === option.value}
                onClick={() => setSinceDays(option.value)}
                className={cn(
                  'h-8 cursor-pointer px-2.5 text-[11px] tracking-[0.06em] uppercase transition-colors',
                  sinceDays === option.value ? 'bg-white/[0.06] text-ink' : 'text-muted hover:text-ink',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
          <Button variant="secondary" size="sm" onClick={newChat} disabled={empty && !failure}>
            <MessageSquarePlus className="size-3.5" />
            New chat
          </Button>
        </div>
      </header>

      <div className="flex-1 space-y-4 pb-4" aria-live="polite">
        {empty && !pending && (
          <Card className="px-5 py-8">
            <p className="text-[10px] tracking-[0.12em] uppercase text-muted">Try asking</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {EXAMPLE_QUESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => ask(question)}
                  className="cursor-pointer border border-line px-3 py-2.5 text-left text-[12px] leading-5 text-ink transition-colors hover:border-accent/60"
                >
                  {question}
                </button>
              ))}
            </div>
          </Card>
        )}

        {messages.map((message) =>
          message.role === 'user' ? (
            <div key={message.id} className="flex justify-end">
              <p className="max-w-[85%] whitespace-pre-wrap border border-line bg-raised px-3.5 py-2.5 text-[13px] leading-6 text-ink sm:max-w-[70%]">
                {message.content}
              </p>
            </div>
          ) : (
            <AssistantBubble key={message.id} message={message} />
          ),
        )}

        {pending && (
          <div className="flex items-center gap-2 text-[11px] tracking-[0.1em] uppercase text-muted">
            <span className="size-1.5 bg-accent pulse-dot" aria-hidden />
            Sentinel is thinking…
          </div>
        )}

        {failure && (
          <div role="alert" className="border border-line px-4 py-3">
            <p className="text-[12px] leading-5 text-ink">
              <span className="mr-2 inline-block size-1.5 bg-accent align-middle" />
              {failure.message}
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-2.5"
              onClick={() => request(failure.question, failure.history)}
            >
              Retry
            </Button>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form
        className="sticky bottom-0 -mx-1 bg-canvas px-1 pt-2 pb-1"
        onSubmit={(event) => {
          event.preventDefault()
          ask(input)
        }}
      >
        <label className="sr-only" htmlFor="ask-sentinel-input">
          Ask Sentinel
        </label>
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            id="ask-sentinel-input"
            value={input}
            rows={2}
            autoFocus
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault()
                ask(input)
              }
            }}
            placeholder="Ask Sentinel anything…  (Shift+Enter for a new line)"
            className="min-h-[64px] w-full resize-none border border-line bg-transparent px-3 py-2.5 text-[13px] text-ink outline-none placeholder:text-muted focus:border-accent"
          />
          <Button type="submit" disabled={!input.trim() || pending} aria-label="Send question">
            <Send className="size-3.5" />
          </Button>
        </div>
      </form>
    </motion.div>
  )
}

function AssistantBubble({ message }: { message: AssistantMessage }) {
  const [open, setOpen] = useState(false)
  const [highlighted, setHighlighted] = useState<number | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const byNumber = new Map(message.sources.map((source) => [source.n, source]))

  useEffect(() => () => window.clearTimeout(timer.current), [])

  function cite(n: number) {
    if (!byNumber.has(n)) return
    setOpen(true)
    setHighlighted(n)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setHighlighted(null), 1800)
    // Wait a frame so the list exists before scrolling to it.
    window.requestAnimationFrame(() => {
      document
        .getElementById(sourceAnchor(message.id, n))
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    })
  }

  return (
    <div className="flex justify-start">
      <Card className="w-full max-w-[92%] px-4 py-3.5 sm:max-w-[80%]">
        <Markdown
          text={message.content}
          hasSource={(n) => byNumber.has(n)}
          sourceTitle={(n) => byNumber.get(n)?.title}
          onCite={cite}
        />

        {message.sources.length > 0 && (
          <div className="mt-3 border-t border-line pt-2.5">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
              className="flex cursor-pointer items-center gap-1.5 text-[10px] tracking-[0.12em] uppercase text-muted hover:text-ink"
            >
              <ChevronDown className={cn('size-3 transition-transform', open && 'rotate-180')} />
              Sources ({message.sources.length})
            </button>
            {open && (
              <ol className="mt-2 space-y-1">
                {message.sources.map((source) => (
                  <li
                    key={`${source.n}-${source.ref_id}`}
                    id={sourceAnchor(message.id, source.n)}
                    className={cn(
                      'flex flex-wrap items-center gap-x-2 gap-y-1 border px-2.5 py-2 transition-colors duration-500',
                      highlighted === source.n ? 'border-accent/60 bg-accent/[0.06]' : 'border-transparent',
                    )}
                  >
                    <span className="w-5 shrink-0 text-[11px] tabular-nums text-accent">[{source.n}]</span>
                    <span className="min-w-0 flex-1 text-[12px] leading-5 text-ink">
                      {source.url ? (
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-start gap-1 hover:text-accent"
                        >
                          {source.title}
                          <ExternalLink className="mt-1 size-3 shrink-0 text-muted" />
                        </a>
                      ) : (
                        source.title
                      )}
                    </span>
                    <SourceBadge source={source.source} />
                    <span className="text-[10px] tracking-[0.08em] uppercase text-muted tabular-nums">
                      {formatMatch(source.similarity)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </Card>
    </div>
  )
}

function sourceAnchor(messageId: string, n: number) {
  return `src-${messageId}-${n}`
}
