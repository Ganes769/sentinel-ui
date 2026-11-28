import { motion } from 'framer-motion'
import { ArrowUpRight, Pause } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DiscoveryList } from '@/components/intelligence/discovery-list'
import { LoadError, LoadingLine } from '@/components/intelligence/load-state'
import { ScrambleText } from '@/components/scramble-text'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useApp } from '@/context/app-context'
import { POLL_INTERVAL_MS, useSentinelData } from '@/context/sentinel-data'
import { latestDiscoveries } from '@/lib/discoveries'
import { formatLongDate, formatTimestamp, greeting, titleCaseStatus } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { AgentRun } from '@/services/api'

export function OverviewPage() {
  const { setDirectiveOpen, chatMessages } = useApp()
  const latestUserChat = [...chatMessages].reverse().find((message) => message.role === 'user')
  const { discoveries, agent, themes, themeName, refresh } = useSentinelData()
  const status = agent.data?.agent_status ?? null
  const running = status === 'running'
  const lastRun = agent.data?.last_run ?? null
  const discoveryCount = discoveries.data?.count
  const highCount = discoveries.data?.discoveries.filter((item) => item.importance === 'high').length
  const recent = latestDiscoveries(discoveries.data?.discoveries ?? [], 6)

  return (
    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
      <section className="border border-line">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(280px,380px)]">
          <div className="flex flex-col justify-center gap-2 border-b border-line px-4 py-4 sm:px-5 lg:border-r lg:border-b-0">
            <p className="text-[11px] tracking-[0.14em] uppercase text-muted">{formatLongDate()}</p>
            <ScrambleText
              as="h1"
              text={`${greeting()}, Ganesh`}
              className="block text-[clamp(24px,3.4vw,34px)] leading-[1.3] font-semibold tracking-normal"
            />
            <p className="max-w-[42ch] text-[13px] leading-5 text-muted">
              Here&apos;s what Sentinel has been working on.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 px-4 py-4 sm:px-5" aria-live="polite">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-semibold tracking-[0.14em] uppercase">Sentinel AI</p>
              <p className="flex items-center gap-2 text-[11px] tracking-[0.1em] uppercase text-ink">
                <span className={cn('size-1.5 shrink-0', running ? 'bg-accent pulse-dot' : 'bg-muted')} />
                {agent.loading && !status ? 'Checking' : status ? titleCaseStatus(status) : 'Offline'}
              </p>
            </div>

            {agent.loading && !agent.data ? (
              <LoadingLine label="Loading agent status…" />
            ) : agent.error && !agent.data ? (
              <LoadError message={agent.error} onRetry={refresh} />
            ) : (
              <>
                <Badge className={cn('w-fit', running ? 'border-accent/40 text-accent' : 'border-line text-muted')}>
                  {running ? 'Agent running' : status ? `Agent ${status}` : 'Agent unreachable'}
                </Badge>

                <dl className="mt-0.5 grid grid-cols-2 gap-3 border-t border-line pt-2.5 text-[12px] sm:grid-cols-4 lg:grid-cols-2">
                  <Stat label="Fetched" value={statValue(lastRun?.fetched)} />
                  <Stat label="New items" value={statValue(lastRun?.new_items)} />
                  <Stat label="Saved" value={statValue(lastRun?.saved)} />
                  <Stat label="Run status" value={lastRun ? titleCaseStatus(lastRun.status) : '—'} />
                </dl>

                <LastRunDetail run={lastRun} />
                {lastRun?.error && <p className="text-[12px] leading-5 text-ink">Run error: {lastRun.error}</p>}
                {agent.error && agent.data && (
                  <p className="text-[12px] leading-5 text-muted">Status refresh failed. {agent.error}</p>
                )}
              </>
            )}

            <p className="text-[12px] leading-5 text-muted">
              {latestUserChat
                ? `Latest chat: ${latestUserChat.text}`
                : 'The monitor reads OpenAI news and arXiv, then saves theme matches.'}
            </p>

            <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
              <Button variant="secondary" disabled>
                <Pause className="size-3.5" />
                Pause monitoring
              </Button>
              <span className="text-[10px] tracking-[0.12em] uppercase text-muted">Coming soon</span>
              <Button onClick={() => setDirectiveOpen(true)}>Talk to Sentinel</Button>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiLink
          label="Discoveries"
          value={discoveryCount}
          hint="Saved by the monitor"
          to="/feed"
          waiting={discoveries.loading && discoveryCount === undefined}
        />
        <KpiLink
          label="High importance"
          value={highCount}
          hint="From the current feed"
          to="/feed?importance=high"
          waiting={discoveries.loading && highCount === undefined}
        />
        <KpiLink
          label="Active themes"
          value={themes.data?.count}
          hint="Used to match discoveries"
          onSelect={() => document.getElementById('themes')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          waiting={themes.loading && !themes.data}
        />
        <Card className="h-full p-4">
          <p className="text-[10px] tracking-[0.12em] uppercase text-muted">Last run saved</p>
          <p className="mt-3 text-[28px] leading-none font-semibold tracking-[-0.04em] tabular-nums">
            {agent.loading && !agent.data ? '…' : statValue(lastRun?.saved)}
          </p>
          <p className="mt-3 text-[11px] tracking-[0.06em] uppercase text-muted">
            {lastRun ? titleCaseStatus(lastRun.status) : 'No run yet'}
          </p>
          <p className="mt-0.5 text-[11px] text-muted">Polls every {POLL_INTERVAL_MS / 1000}s</p>
        </Card>
      </section>

      <section id="themes" className="mt-5 grid gap-3 lg:grid-cols-3">
        <Card className="p-4 sm:p-5 lg:col-span-2">
          <h2 className="text-[12px] font-semibold tracking-[0.12em] uppercase">Active themes</h2>
          <p className="mt-1 text-[11px] text-muted">Names the feed uses when a discovery lists theme ids</p>
          <div className="mt-4">
            {themes.loading && !themes.data ? (
              <LoadingLine label="Loading themes…" />
            ) : themes.error && !themes.data ? (
              <LoadError message={themes.error} onRetry={refresh} />
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {themes.data?.themes.map((theme) => (
                  <li key={theme.id} className="border border-line px-3 py-3">
                    <p className="text-[13px] font-medium text-ink">{theme.name}</p>
                    <p className="mt-1 text-[12px] leading-5 text-muted">{theme.description}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <h2 className="text-[12px] font-semibold tracking-[0.12em] uppercase">Discoveries this week</h2>
          <p className="mt-1 text-[11px] tracking-[0.1em] uppercase text-muted">Coming soon</p>
          <p className="mt-4 text-[12px] leading-5 text-muted">
            A weekly chart needs an aggregate endpoint. The count above is the live discovery total.
          </p>
        </Card>
      </section>

      <section className="mt-5">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-[12px] font-semibold tracking-[0.12em] uppercase">Recent intelligence</h2>
            <p className="mt-1 text-[11px] text-muted">Latest discoveries from the monitor</p>
          </div>
          <Link to="/feed" className="text-[11px] tracking-[0.1em] uppercase text-muted hover:text-ink">
            View feed
          </Link>
        </div>
        {discoveries.loading && !discoveries.data ? (
          <LoadingLine label="Loading discoveries…" />
        ) : discoveries.error && !discoveries.data ? (
          <LoadError message={discoveries.error} onRetry={refresh} />
        ) : (
          <Card>
            <DiscoveryList
              items={recent}
              themeName={themeName}
              emptyLabel="No discoveries yet. The monitor saves items after the next run."
            />
          </Card>
        )}
      </section>
    </motion.div>
  )
}

function statValue(value: number | null | undefined) {
  return value === null || value === undefined ? '—' : String(value)
}

function LastRunDetail({ run }: { run: AgentRun | null }) {
  if (!run) {
    return <p className="text-[12px] leading-5 text-muted">No run recorded yet.</p>
  }
  return (
    <p className="text-[12px] leading-5 text-muted">
      Run {run.id} started {formatTimestamp(run.started_at)}
      {run.finished_at ? `, finished ${formatTimestamp(run.finished_at)}` : ', still running'}
    </p>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-[10px] tracking-[0.12em] uppercase text-muted">{label}</dt>
      <dd className="text-ink tabular-nums">{value}</dd>
    </div>
  )
}

function KpiLink({
  label,
  value,
  hint,
  to,
  onSelect,
  waiting,
}: {
  label: string
  value: number | undefined
  hint: string
  to?: string
  onSelect?: () => void
  waiting: boolean
}) {
  const card = (
    <Card className="h-full p-4 text-left transition-colors group-hover:border-ink/30">
      <div className="flex items-center justify-between">
        <p className="text-[10px] tracking-[0.12em] uppercase text-muted">{label}</p>
        <ArrowUpRight className="size-3.5 text-muted transition-colors group-hover:text-ink" />
      </div>
      <p className="mt-3 text-[28px] leading-none font-semibold tracking-[-0.04em] tabular-nums">
        {waiting ? '…' : value === undefined ? '—' : value}
      </p>
      <p className="mt-3 text-[11px] text-muted">{hint}</p>
    </Card>
  )

  if (to) {
    return (
      <Link to={to} className="group">
        {card}
      </Link>
    )
  }

  return (
    <button type="button" onClick={onSelect} className="group cursor-pointer">
      {card}
    </button>
  )
}
