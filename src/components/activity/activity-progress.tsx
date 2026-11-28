import { motion, useReducedMotion } from 'framer-motion'
import { useMemo } from 'react'
import { formatSourceName } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { ActivityEvent, AgentRun, AgentStatusResponse } from '@/services/api'

type StageKey = 'monitor' | 'analyze' | 'save'

type Stage = {
  key: StageKey
  label: string
  detail: string
  done: boolean
  active: boolean
}

export function ActivityProgress({
  events,
  agent,
}: {
  events: ActivityEvent[]
  agent: AgentStatusResponse | null
}) {
  const reduceMotion = useReducedMotion()
  const run = agent?.last_run ?? null
  const agentRunning = agent?.agent_status === 'running'
  const discoveryEvents = events.filter((event) => event.type === 'discovery.created')
  const okDiscoveries = discoveryEvents.filter((event) => event.status === 'ok')
  const failedEvents = events.filter((event) => event.status === 'failed')
  const hasDiscoveries = okDiscoveries.length > 0
  const runFinished = Boolean(run?.finished_at) || run?.status === 'ok' || run?.status === 'failed'

  const stages = useMemo<Stage[]>(
    () => buildStages({ agentRunning, hasDiscoveries, run, runFinished }),
    [agentRunning, hasDiscoveries, run, runFinished],
  )

  const sourceBars = useMemo(() => {
    const counts = new Map<string, number>()
    for (const event of okDiscoveries) {
      const source = String(event.meta?.source_name ?? 'unknown')
      counts.set(source, (counts.get(source) ?? 0) + 1)
    }
    const max = Math.max(...counts.values(), 1)
    return [...counts.entries()]
      .map(([source, count]) => ({
        source,
        count,
        ratio: count / max,
      }))
      .sort((a, b) => b.count - a.count)
  }, [okDiscoveries])

  const completedStages = stages.filter((stage) => stage.done).length
  const progress = stages.length === 0 ? 0 : completedStages / stages.length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[12px] font-semibold tracking-[0.12em] uppercase">Work in progress</h2>
          <p className="mt-1 text-[11px] text-muted">
            {hasDiscoveries
              ? `${okDiscoveries.length} discoveries saved from the monitor`
              : 'Waiting for the next discovery event'}
          </p>
        </div>
        <p className="flex items-baseline gap-2 text-[18px] font-semibold tabular-nums tracking-[-0.04em]">
          <motion.span
            key={okDiscoveries.length}
            initial={reduceMotion ? false : { opacity: 0.35, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28 }}
          >
            {okDiscoveries.length}
          </motion.span>
          <span className="text-[10px] tracking-[0.12em] uppercase text-muted">done</span>
        </p>
      </div>

      <div className="relative h-1.5 overflow-hidden bg-line/60">
        <motion.div
          className="absolute inset-y-0 left-0 bg-accent"
          initial={reduceMotion ? false : { width: 0 }}
          animate={{ width: `${Math.max(progress, hasDiscoveries ? 0.34 : 0.12) * 100}%` }}
          transition={{ duration: reduceMotion ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }}
        />
        {agentRunning && !reduceMotion && (
          <span className="activity-scan absolute inset-y-0 w-16 bg-[linear-gradient(90deg,transparent,rgba(200,240,49,0.55),transparent)]" />
        )}
      </div>

      <ol className="grid gap-3 sm:grid-cols-3">
        {stages.map((stage, index) => (
          <li key={stage.key} className="relative">
            {index < stages.length - 1 && (
              <motion.span
                aria-hidden
                className="absolute top-3 right-[-0.75rem] hidden h-px w-6 bg-line sm:block"
                initial={reduceMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: stage.done ? 1 : 0.35 }}
                transition={{ delay: reduceMotion ? 0 : 0.18 * index, duration: 0.45 }}
                style={{ transformOrigin: 'left' }}
              />
            )}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduceMotion ? 0 : 0.1 * index, duration: 0.35 }}
              className={cn(
                'border px-3 py-3',
                stage.done ? 'border-accent/40' : stage.active ? 'border-ink/30' : 'border-line',
              )}
            >
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'size-2 shrink-0',
                    stage.done ? 'bg-accent' : stage.active ? 'bg-accent pulse-dot' : 'bg-muted',
                  )}
                />
                <p className="text-[11px] tracking-[0.12em] uppercase text-ink">{stage.label}</p>
                <p className="ml-auto text-[10px] tracking-[0.1em] uppercase text-muted">
                  {stage.done ? 'Done' : stage.active ? 'Active' : 'Waiting'}
                </p>
              </div>
              <p className="mt-2 text-[12px] leading-5 text-muted">{stage.detail}</p>
            </motion.div>
          </li>
        ))}
      </ol>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(220px,0.8fr)]">
        <div>
          <p className="text-[10px] tracking-[0.12em] uppercase text-muted">Saved by source</p>
          {sourceBars.length === 0 ? (
            <p className="mt-3 text-[12px] leading-5 text-muted">No discovery events yet.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {sourceBars.map((item, index) => (
                <li key={item.source}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-[11px]">
                    <span className="tracking-[0.08em] uppercase text-muted">
                      {formatSourceName(item.source)}
                    </span>
                    <span className="tabular-nums text-ink">{item.count}</span>
                  </div>
                  <div className="h-2 bg-line/50">
                    <motion.div
                      className="h-full bg-accent"
                      initial={reduceMotion ? false : { width: 0 }}
                      animate={{ width: `${Math.max(item.ratio * 100, 8)}%` }}
                      transition={{
                        delay: reduceMotion ? 0 : 0.15 + index * 0.08,
                        duration: 0.7,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border border-line px-3 py-3">
          <p className="text-[10px] tracking-[0.12em] uppercase text-muted">Session snapshot</p>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-[12px]">
            <Metric label="Events" value={String(events.length)} />
            <Metric label="Saved" value={String(okDiscoveries.length)} />
            <Metric label="Failed" value={String(failedEvents.length)} />
            <Metric
              label="Last run"
              value={run ? run.status : 'None'}
            />
          </dl>
          {!run && (
            <p className="mt-3 text-[11px] leading-5 text-muted">
              Last run stays empty until Celery writes an agent_runs row.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] tracking-[0.12em] uppercase text-muted">{label}</dt>
      <dd className="mt-1 text-[13px] capitalize text-ink tabular-nums">{value}</dd>
    </div>
  )
}

function buildStages({
  agentRunning,
  hasDiscoveries,
  run,
  runFinished,
}: {
  agentRunning: boolean
  hasDiscoveries: boolean
  run: AgentRun | null
  runFinished: boolean
}): Stage[] {
  const fetched = (run?.fetched ?? 0) > 0 || hasDiscoveries
  const analyzed = (run?.new_items ?? 0) > 0 || hasDiscoveries
  const saved = (run?.saved ?? 0) > 0 || hasDiscoveries

  return [
    {
      key: 'monitor',
      label: 'Monitor',
      detail: fetched
        ? run
          ? `Fetched ${run.fetched} items`
          : 'Sources read and discoveries recorded'
        : agentRunning
          ? 'Polling OpenAI news and arXiv'
          : 'Waiting for the next poll',
      done: fetched || runFinished,
      active: agentRunning && !fetched,
    },
    {
      key: 'analyze',
      label: 'Analyze',
      detail: analyzed
        ? run
          ? `${run.new_items} new items scored`
          : 'Theme match and importance assigned'
        : fetched
          ? 'Scoring new items'
          : 'Waiting for fresh items',
      done: analyzed,
      active: agentRunning && fetched && !analyzed,
    },
    {
      key: 'save',
      label: 'Save',
      detail: saved
        ? run
          ? `Saved ${run.saved} discoveries`
          : 'Discoveries written to the feed'
        : analyzed
          ? 'Writing matched discoveries'
          : 'Waiting for matches',
      done: saved,
      active: agentRunning && analyzed && !saved,
    },
  ]
}
