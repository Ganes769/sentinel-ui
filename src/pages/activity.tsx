import { motion, useReducedMotion } from 'framer-motion'
import { ActivityProgress } from '@/components/activity/activity-progress'
import { LoadError, LoadingLine } from '@/components/intelligence/load-state'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { useApp } from '@/context/app-context'
import { POLL_INTERVAL_MS, useSentinelData } from '@/context/sentinel-data'
import { formatRelative, formatSourceName, formatTimestamp, titleCaseStatus } from '@/lib/format'
import { importanceMeta } from '@/lib/presentation'
import { cn } from '@/lib/utils'
import type { ActivityEvent, Importance, LiveDiscovery } from '@/services/api'

export function ActivityPage() {
  const { chatMessages, setSelectedDiscovery } = useApp()
  const userChats = chatMessages.filter((message) => message.role === 'user').slice(-5).reverse()
  const { agent, activity, discoveries, refresh } = useSentinelData()
  const reduceMotion = useReducedMotion()
  const status = agent.data?.agent_status ?? null
  const run = agent.data?.last_run ?? null
  const running = status === 'running'
  const events = activity.data?.events ?? []
  const waiting = activity.loading && !activity.data
  const failed = Boolean(activity.error) && !activity.data

  function openDiscovery(event: ActivityEvent) {
    const discoveryId = event.meta?.discovery_id
    if (typeof discoveryId !== 'number') return
    const match = discoveries.data?.discoveries.find((item) => item.id === discoveryId)
    if (match) {
      setSelectedDiscovery(match)
      return
    }
    setSelectedDiscovery(eventToDiscovery(event))
  }

  return (
    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[clamp(24px,3vw,32px)] font-semibold tracking-[-0.03em]">Live Activity</h1>
          <p className="mt-1.5 max-w-xl text-[13px] leading-6 text-muted">
            What the monitor has finished. Refreshes every {POLL_INTERVAL_MS / 1000} seconds from
            /api/v1/activity/.
          </p>
        </div>
        <p className="flex items-center gap-2 text-[10px] tracking-[0.12em] uppercase text-muted">
          <span className={cn('size-1.5', running ? 'bg-accent pulse-dot' : 'bg-muted')} />
          {agent.loading && !status ? 'Checking agent' : status ? `Agent ${status}` : 'Agent unreachable'}
        </p>
      </header>

      <Card className="p-4 sm:p-5">
        {waiting ? (
          <LoadingLine label="Loading activity…" />
        ) : failed ? (
          <LoadError message={activity.error ?? 'Could not load activity.'} onRetry={refresh} />
        ) : (
          <ActivityProgress events={events} agent={agent.data} />
        )}
      </Card>

      <section className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.8fr)]">
        <Card className="overflow-hidden">
          <div className="border-b border-line px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-[12px] font-semibold tracking-[0.12em] uppercase">Event stream</h2>
                <p className="mt-1 text-[11px] text-muted">
                  {activity.data ? `${activity.data.count} events from the monitor` : 'Activity events'}
                </p>
              </div>
              {activity.updatedAt && (
                <p className="text-[10px] tracking-[0.08em] uppercase text-muted">
                  Updated {formatTimestamp(new Date(activity.updatedAt).toISOString())}
                </p>
              )}
            </div>
          </div>

          {activity.error && activity.data && (
            <p className="border-b border-line px-4 py-2 text-[12px] text-muted sm:px-5">
              Refresh failed: {activity.error}
            </p>
          )}

          {waiting ? (
            <div className="px-4 py-8 sm:px-5">
              <LoadingLine label="Loading events…" />
            </div>
          ) : failed ? (
            <div className="px-4 py-6 sm:px-5">
              <LoadError message={activity.error ?? 'Could not load activity.'} onRetry={refresh} />
            </div>
          ) : events.length === 0 ? (
            <p className="px-4 py-10 text-center text-[12px] tracking-[0.08em] uppercase text-muted sm:px-5">
              No activity events yet.
            </p>
          ) : (
            <ol className="relative">
              {events.map((event, index) => {
                const importance = asImportance(event.meta?.importance)
                const canOpen = typeof event.meta?.discovery_id === 'number'
                return (
                  <motion.li
                    key={event.id}
                    initial={reduceMotion ? false : { opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: reduceMotion ? 0 : Math.min(index * 0.05, 0.35), duration: 0.28 }}
                    className="border-t border-line first:border-t-0"
                  >
                    <button
                      type="button"
                      disabled={!canOpen}
                      onClick={() => openDiscovery(event)}
                      className={cn(
                        'flex w-full gap-3 px-4 py-4 text-left sm:px-5',
                        canOpen ? 'cursor-pointer hover:bg-white/[0.02]' : 'cursor-default',
                      )}
                    >
                      <span className="relative mt-1.5 flex flex-col items-center">
                        <span
                          className={cn(
                            'size-2.5 shrink-0',
                            event.status === 'ok' && 'bg-accent',
                            event.status === 'failed' && 'bg-ink',
                            event.status === 'running' && 'bg-accent pulse-dot',
                            event.status !== 'ok' &&
                              event.status !== 'failed' &&
                              event.status !== 'running' &&
                              'bg-muted',
                          )}
                        />
                        {index < events.length - 1 && <span className="mt-1 w-px flex-1 bg-line" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <Badge className="border-line text-muted">{labelType(event.type)}</Badge>
                          <Badge
                            className={
                              event.status === 'ok'
                                ? 'border-accent/40 text-accent'
                                : event.status === 'failed'
                                  ? 'border-line text-ink'
                                  : 'border-line text-muted'
                            }
                          >
                            {titleCaseStatus(String(event.status))}
                          </Badge>
                          {importance && (
                            <Badge className={importanceMeta[importance].badge}>
                              {importanceMeta[importance].label}
                            </Badge>
                          )}
                          <span className="text-[10px] tracking-[0.08em] uppercase text-muted">
                            {formatRelative(event.timestamp)}
                          </span>
                        </span>
                        <span className="mt-1.5 block text-[13px] font-medium tracking-[-0.01em] text-ink">
                          {event.message}
                        </span>
                        <span className="mt-1 block text-[11px] leading-5 text-muted">
                          {event.meta?.source_name
                            ? formatSourceName(String(event.meta.source_name))
                            : 'Monitor'}
                          {typeof event.meta?.relevance_score === 'number'
                            ? ` · ${Math.round(event.meta.relevance_score * 100)}% relevance`
                            : ''}
                          {event.run_id ? ` · run ${event.run_id}` : ''}
                          {canOpen ? ' · open discovery' : ''}
                        </span>
                      </span>
                    </button>
                  </motion.li>
                )
              })}
            </ol>
          )}
        </Card>

        <div className="space-y-3">
          <Card className="p-4 sm:p-5">
            <h2 className="text-[12px] font-semibold tracking-[0.12em] uppercase">Latest run</h2>
            {agent.loading && !agent.data ? (
              <p className="mt-3 text-[12px] text-muted">Loading agent status…</p>
            ) : agent.error && !agent.data ? (
              <p className="mt-3 text-[12px] leading-5 text-ink">{agent.error}</p>
            ) : !run ? (
              <p className="mt-3 text-[12px] leading-5 text-muted">
                No run recorded yet. Celery worker and beat need to write an agent_runs row before this
                fills in.
              </p>
            ) : (
              <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <Field label="Status" value={titleCaseStatus(run.status)} />
                <Field label="Run" value={String(run.id)} />
                <Field label="Fetched" value={String(run.fetched)} />
                <Field label="New items" value={String(run.new_items)} />
                <Field label="Saved" value={String(run.saved)} />
                <Field label="Started" value={formatTimestamp(run.started_at)} />
                <Field label="Finished" value={formatTimestamp(run.finished_at)} />
                <Field label="Error" value={run.error ?? 'None'} />
              </dl>
            )}
          </Card>

          {userChats.length > 0 && (
            <Card className="p-4 sm:p-5">
              <h2 className="text-[12px] font-semibold tracking-[0.12em] uppercase">Recent chat</h2>
              <p className="mt-1 text-[11px] text-muted">From Talk to Sentinel on this device.</p>
              <ul className="mt-3 space-y-2">
                {userChats.map((message) => (
                  <li key={message.id} className="border border-line px-3 py-2.5">
                    <p className="text-[12px] leading-5 text-ink">{message.text}</p>
                    <p className="mt-1 text-[10px] tracking-[0.08em] uppercase text-muted">{message.time}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </section>
    </motion.div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] tracking-[0.12em] uppercase text-muted">{label}</dt>
      <dd className="mt-1 text-[13px] text-ink">{value}</dd>
    </div>
  )
}

function labelType(type: string) {
  if (type === 'discovery.created') return 'Discovery'
  return type.replace(/\./g, ' ')
}

function asImportance(value: unknown): Importance | null {
  return value === 'high' || value === 'medium' || value === 'low' ? value : null
}

function eventToDiscovery(event: ActivityEvent): LiveDiscovery {
  const title = event.message.includes(':')
    ? event.message.slice(event.message.indexOf(':') + 1).trim()
    : event.message
  return {
    id: Number(event.meta?.discovery_id ?? 0),
    document_external_id: String(event.meta?.url ?? event.id),
    source_name: String(event.meta?.source_name ?? 'unknown'),
    title,
    summary: event.message,
    what_happened: event.message,
    why_it_matters: 'Opened from the activity stream.',
    importance: asImportance(event.meta?.importance) ?? 'medium',
    relevance_score: typeof event.meta?.relevance_score === 'number' ? event.meta.relevance_score : 0,
    theme_ids: [],
    category: 'AI Research',
    url: String(event.meta?.url ?? '#'),
    published_at: event.timestamp,
    discovered_at: event.timestamp,
  }
}
