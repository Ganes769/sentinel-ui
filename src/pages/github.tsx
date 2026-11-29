import { motion } from 'framer-motion'
import { ArrowLeft, ArrowUpRight, LoaderCircle, RefreshCw, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { GithubEventFeed } from '@/components/github/event-feed'
import { GithubRepositoryList } from '@/components/github/repository-list'
import { GithubSettingsPanel } from '@/components/github/settings-panel'
import { LoadError, LoadingLine } from '@/components/intelligence/load-state'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useApp } from '@/context/app-context'
import { useSentinelData } from '@/context/sentinel-data'
import { formatRelative, formatTimestamp } from '@/lib/format'
import { githubEventCategoryLabel, githubTypeLabel } from '@/lib/github'
import { GITHUB_POLL_INTERVAL_MS, useGithubOverview } from '@/lib/use-github-overview'
import { cn } from '@/lib/utils'
import {
  API_BASE_URL,
  GITHUB_EVENT_CATEGORIES,
  GITHUB_EVENTS_LIMIT,
  analyzeGithub,
  currentGithubAnalysis,
  githubErrorMessage,
  syncGithub,
  updateGithubSettings,
  type GithubAnalyzeResult,
  type GithubEventCategory,
  type GithubSettingsUpdate,
  type GithubStats,
  type GithubSyncResult,
} from '@/services/api'

const limitOptions = [25, 50, 100, 200] as const

const statCards: { key: keyof GithubStats; label: string; category?: GithubEventCategory }[] = [
  { key: 'repositories_monitored', label: 'Repositories monitored' },
  { key: 'new_releases', label: 'New releases', category: 'release' },
  { key: 'open_issues', label: 'Open issues', category: 'issue' },
  { key: 'failed_ci_workflows', label: 'Failed CI workflows', category: 'ci_failure' },
]

type AnalysisOutcome = { ok: true; result: GithubAnalyzeResult } | { ok: false; message: string }
type AnalysisAlert = { title: string; messages: string[] }

function settleAnalysis(request: Promise<GithubAnalyzeResult>): Promise<AnalysisOutcome> {
  return request.then(
    (result) => ({ ok: true as const, result }),
    (error: unknown) => ({ ok: false as const, message: githubErrorMessage(error) }),
  )
}

/** The agent's errors array as readable lines, whatever shape each entry has. */
function analysisErrors(result: GithubAnalyzeResult): string[] {
  return (result.errors ?? []).map((entry) => {
    if (typeof entry === 'string') return entry
    if (entry && typeof entry === 'object') {
      const record = entry as Record<string, unknown>
      const text = record.error ?? record.message ?? record.detail
      if (typeof text === 'string' && text) return text
    }
    return JSON.stringify(entry) ?? String(entry)
  })
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`
}

function readCategory(value: string | null): GithubEventCategory | null {
  return (GITHUB_EVENT_CATEGORIES as readonly string[]).includes(value ?? '')
    ? (value as GithubEventCategory)
    : null
}

function readLimit(value: string | null): number {
  const parsed = Number(value)
  return (limitOptions as readonly number[]).includes(parsed) ? parsed : GITHUB_EVENTS_LIMIT.default
}

export function GithubPage() {
  const { notify } = useApp()
  const { refresh: refreshSentinel } = useSentinelData()
  const [params, setParams] = useSearchParams()
  const category = readCategory(params.get('category'))
  const eventsLimit = readLimit(params.get('limit'))
  const overview = useGithubOverview({ eventsLimit, category })
  const { data, refresh } = overview

  const [syncing, setSyncing] = useState(false)
  const [syncResult, setSyncResult] = useState<GithubSyncResult | null>(null)
  const [syncError, setSyncError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  // An analysis keeps running if you leave this page, so pick it up again on return.
  const [analyzing, setAnalyzing] = useState(() => currentGithubAnalysis() !== null)
  const [analysis, setAnalysis] = useState<GithubAnalyzeResult | null>(null)
  const [analysisAlert, setAnalysisAlert] = useState<AnalysisAlert | null>(null)

  function patchParams(update: (next: URLSearchParams) => void) {
    const next = new URLSearchParams(params)
    update(next)
    setParams(next, { replace: true })
  }

  function selectCategory(value: GithubEventCategory | null) {
    patchParams((next) => {
      if (value) next.set('category', value)
      else next.delete('category')
    })
  }

  function showCategory(value: GithubEventCategory) {
    selectCategory(value)
    document.getElementById('github-events')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function selectLimit(value: number) {
    patchParams((next) => {
      if (value === GITHUB_EVENTS_LIMIT.default) next.delete('limit')
      else next.set('limit', String(value))
    })
  }

  const showAnalysis = useCallback(
    (outcome: AnalysisOutcome) => {
      setAnalyzing(false)
      if (!outcome.ok) {
        setAnalysisAlert({ title: 'AI analysis failed', messages: [outcome.message] })
        return
      }
      const { result } = outcome
      const errors = analysisErrors(result)
      setAnalysis(result)
      if (result.sync) setSyncResult(result.sync)
      if (result.status === 'failed') {
        setAnalysisAlert({
          title: 'AI analysis failed',
          messages: errors.length > 0 ? errors : ['The agent reported a failure without any detail.'],
        })
      } else if (errors.length > 0) {
        setAnalysisAlert({
          title: `AI analysis finished with ${plural(errors.length, 'error', 'errors')}`,
          messages: errors,
        })
      }
      // The analysis starts with a sync, so the overview has changed too.
      void refresh()
    },
    [refresh],
  )

  useEffect(() => {
    const pending = currentGithubAnalysis()
    if (!pending) return
    let active = true
    void settleAnalysis(pending).then((outcome) => {
      if (active) showAnalysis(outcome)
    })
    return () => {
      active = false
    }
  }, [showAnalysis])

  async function analyze() {
    if (analyzing || syncing) return
    setAnalyzing(true)
    setAnalysisAlert(null)
    const outcome = await settleAnalysis(analyzeGithub())
    // New discoveries belong in the feed and Live Activity straight away.
    refreshSentinel()
    if (outcome.ok && outcome.result.status !== 'failed') {
      const saved = outcome.result.discoveries_saved ?? 0
      notify(`AI analysis finished · ${plural(saved, 'discovery', 'discoveries')} saved`)
    } else {
      notify('AI analysis failed')
    }
    showAnalysis(outcome)
  }

  async function sync() {
    if (syncing || analyzing) return
    setSyncing(true)
    setSyncError(null)
    try {
      const result = await syncGithub()
      setSyncResult(result)
      const refreshed = await refresh()
      const saved = result.new_events_saved ?? 0
      notify(
        refreshed
          ? `GitHub sync finished · ${saved} new ${saved === 1 ? 'event' : 'events'}`
          : 'GitHub sync finished · refresh failed',
      )
    } catch (error) {
      setSyncError(githubErrorMessage(error))
      notify('GitHub sync failed')
    } finally {
      setSyncing(false)
    }
  }

  async function saveSettings(next: GithubSettingsUpdate): Promise<boolean> {
    setSaving(true)
    setSaveError(null)
    try {
      await updateGithubSettings(next)
    } catch (error) {
      setSaveError(githubErrorMessage(error))
      setSaving(false)
      notify('GitHub settings not saved')
      return false
    }
    const refreshed = await refresh()
    setSaving(false)
    if (!refreshed) {
      setSaveError('Settings were saved, but the page could not reload them. They will show after the next refresh.')
    }
    notify('GitHub settings saved')
    return refreshed
  }

  const waiting = overview.loading && !data
  const failed = Boolean(overview.error) && !data

  return (
    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
      <Link
        to="/integrations"
        className="mb-3 inline-flex items-center gap-1.5 text-[10px] tracking-[0.1em] uppercase text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3" />
        Personal Integrations
      </Link>

      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[clamp(24px,3vw,32px)] font-semibold tracking-[-0.03em]">GitHub Monitoring</h1>
          <p className="mt-1.5 max-w-xl text-[13px] leading-6 text-muted">
            Repositories, events, and sync settings from {API_BASE_URL}. Refreshes every{' '}
            {GITHUB_POLL_INTERVAL_MS / 1000}s while this page is open.
          </p>
          {data && (
            <p className="mt-2 text-[10px] leading-5 tracking-[0.12em] uppercase text-muted">
              <span
                className={cn('mr-1.5 inline-block size-1.5 align-middle', data.settings.enabled ? 'bg-accent' : 'bg-muted')}
              />
              {data.settings.enabled ? 'Monitoring on' : 'Monitoring off'}
              {' · '}
              {data.settings.last_sync_at ? `Last sync ${formatRelative(data.settings.last_sync_at)}` : 'Never synced'}
              {overview.updatedAt
                ? ` · Page updated ${formatTimestamp(new Date(overview.updatedAt).toISOString())}`
                : ''}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={syncing || analyzing || waiting}
            onClick={() => void sync()}
          >
            <RefreshCw className={cn('size-3.5', syncing && 'animate-spin')} />
            {syncing ? 'Syncing…' : 'Sync now'}
          </Button>
          <Button size="sm" disabled={analyzing || syncing || waiting} onClick={() => void analyze()}>
            {analyzing ? <LoaderCircle className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
            {analyzing ? 'Analyzing…' : 'Analyze with AI'}
          </Button>
        </div>
      </header>

      {analyzing && (
        <p role="status" className="mb-4 flex items-start gap-2 text-[12px] leading-5 text-muted">
          <LoaderCircle className="mt-0.5 size-3.5 shrink-0 animate-spin text-accent" />
          <span>
            <span className="text-ink">Analyzing GitHub events with Ollama…</span> This syncs first, then
            analyzes the new events. It can take a minute or more, and keeps running if you leave this page.
          </span>
        </p>
      )}
      {analysisAlert && !analyzing && (
        <div role="alert" className="mb-4 border border-accent/40 bg-card px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12px] font-medium text-accent">{analysisAlert.title}</p>
            <button
              type="button"
              onClick={() => setAnalysisAlert(null)}
              className="shrink-0 cursor-pointer text-[10px] tracking-[0.1em] uppercase text-muted hover:text-ink"
            >
              Dismiss
            </button>
          </div>
          <ul className="mt-2 flex flex-col gap-1.5">
            {analysisAlert.messages.map((message, index) => (
              <li key={index} className="text-[12px] leading-5 break-words text-ink">
                {message}
              </li>
            ))}
          </ul>
        </div>
      )}
      {analysis && !analyzing && <AnalysisSummary result={analysis} />}
      {syncing && (
        <p role="status" className="mb-4 text-[12px] leading-5 text-muted">
          Syncing with GitHub. This checks every repository and can take up to a minute.
        </p>
      )}
      {syncError && !syncing && (
        <p role="alert" className="mb-4 text-[12px] leading-5 text-accent">
          Sync failed: {syncError}
        </p>
      )}
      {syncResult && !syncing && <SyncSummary result={syncResult} />}
      {overview.error && data && (
        <p className="mb-4 text-[12px] leading-5 text-muted">
          Refresh failed: {overview.error} Showing the last successful response.
        </p>
      )}

      {waiting ? (
        <LoadingLine label="Loading GitHub monitoring…" />
      ) : failed || !data ? (
        <LoadError message={overview.error ?? 'Could not load GitHub monitoring.'} onRetry={() => void refresh()} />
      ) : (
        <>
          <section aria-label="GitHub stats" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map((stat) => {
              const filter = stat.category
              const card = (
                <Card className="h-full p-4 text-left transition-colors group-hover:border-ink/30">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] tracking-[0.12em] uppercase text-muted">{stat.label}</p>
                    {filter && (
                      <ArrowUpRight className="size-3.5 shrink-0 text-muted transition-colors group-hover:text-ink" />
                    )}
                  </div>
                  <p className="mt-3 text-[28px] leading-none font-semibold tracking-[-0.04em] tabular-nums">
                    {data.stats[stat.key] ?? '—'}
                  </p>
                  <p className="mt-3 text-[11px] text-muted">
                    {filter ? 'View in events' : `${data.repositories_count} synced from GitHub`}
                  </p>
                </Card>
              )
              return filter ? (
                <button
                  key={stat.key}
                  type="button"
                  onClick={() => showCategory(filter)}
                  className="group cursor-pointer"
                >
                  {card}
                </button>
              ) : (
                <div key={stat.key}>{card}</div>
              )
            })}
          </section>

          {/* Settings sit above the lists on narrow screens and beside them on wide ones. */}
          <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <aside aria-label="GitHub settings" className="xl:order-last">
              <GithubSettingsPanel
                settings={data.settings}
                saving={saving}
                error={saveError}
                onSave={saveSettings}
              />
            </aside>
            <div className="flex min-w-0 flex-col gap-5">
              <section>
                <div className="mb-3 flex items-end justify-between gap-3">
                  <h2 className="text-[12px] font-semibold tracking-[0.12em] uppercase">Repositories</h2>
                  <p className="text-[10px] tracking-[0.12em] uppercase text-muted">
                    {data.repositories_count} total
                  </p>
                </div>
                <Card>
                  <GithubRepositoryList repositories={data.repositories} />
                </Card>
              </section>

              <section id="github-events" className="scroll-mt-4">
                <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                  <h2 className="text-[12px] font-semibold tracking-[0.12em] uppercase">Events</h2>
                  <div className="flex items-center gap-1.5">
                    <span id="github-limit-label" className="mr-1 text-[10px] tracking-[0.12em] uppercase text-muted">
                      Show up to
                    </span>
                    <div role="group" aria-labelledby="github-limit-label" className="flex gap-1.5">
                      {limitOptions.map((option) => (
                        <FilterChip
                          key={option}
                          active={eventsLimit === option}
                          onClick={() => selectLimit(option)}
                        >
                          {String(option)}
                        </FilterChip>
                      ))}
                    </div>
                  </div>
                </div>
                <div role="group" aria-label="Event category" className="mb-3 flex flex-wrap gap-1.5">
                  <FilterChip active={category === null} onClick={() => selectCategory(null)}>
                    All events
                  </FilterChip>
                  {GITHUB_EVENT_CATEGORIES.map((item) => (
                    <FilterChip key={item} active={category === item} onClick={() => selectCategory(item)}>
                      {githubEventCategoryLabel[item]}
                    </FilterChip>
                  ))}
                </div>

                {overview.eventsStale ? (
                  overview.error ? (
                    <LoadError
                      message={`Could not load these events. ${overview.error}`}
                      onRetry={() => void refresh()}
                    />
                  ) : (
                    <LoadingLine label="Loading events…" />
                  )
                ) : (
                  <>
                    <p className="mb-2 text-[10px] tracking-[0.12em] uppercase text-muted">
                      {data.events.length} shown
                      {category ? ` · ${githubEventCategoryLabel[category]} only` : ''}
                      {data.events.length >= eventsLimit && eventsLimit < GITHUB_EVENTS_LIMIT.max
                        ? ' · limit reached, raise it to see more'
                        : ''}
                    </p>
                    <Card>
                      <GithubEventFeed
                        events={data.events}
                        emptyLabel={
                          category
                            ? `Nothing under ${githubEventCategoryLabel[category]} yet.`
                            : 'No events yet. Run a sync to load recent activity.'
                        }
                      />
                    </Card>
                  </>
                )}
              </section>
            </div>

          </div>
        </>
      )}
    </motion.div>
  )
}

function AnalysisSummary({ result }: { result: GithubAnalyzeResult }) {
  const parts = [
    result.status ? `Status ${result.status}` : null,
    result.events_analyzed !== undefined ? `${plural(result.events_analyzed, 'event', 'events')} analyzed` : null,
    result.discoveries_saved !== undefined
      ? `${plural(result.discoveries_saved, 'discovery', 'discoveries')} saved`
      : null,
  ].filter(Boolean)

  return (
    <Card className="mb-4 px-4 py-3">
      <p className="text-[10px] tracking-[0.12em] uppercase text-muted">Last AI analysis from this page</p>
      <p className="mt-1.5 text-[12px] leading-5 text-ink">{parts.join(' · ') || 'Analysis finished.'}</p>
      {result.status !== 'failed' && result.events_analyzed === 0 && (result.errors ?? []).length === 0 && (
        <p className="mt-1 text-[12px] leading-5 text-muted">
          There were no new events for Ollama to analyze.
        </p>
      )}
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] tracking-[0.1em] uppercase">
        <Link to="/feed?source=github" className="text-accent hover:text-ink">
          GitHub discoveries in the feed
        </Link>
        <Link to="/activity" className="text-muted hover:text-ink">
          Live Activity
        </Link>
      </p>
    </Card>
  )
}

function SyncSummary({ result }: { result: GithubSyncResult }) {
  const warnings = result.warnings ?? []
  const parts = [
    result.status ? `Status ${result.status}` : null,
    result.repositories_checked !== undefined ? `${result.repositories_checked} repositories checked` : null,
    result.events_fetched !== undefined ? `${result.events_fetched} events fetched` : null,
    result.new_events_saved !== undefined ? `${result.new_events_saved} new saved` : null,
  ].filter(Boolean)

  return (
    <Card className="mb-4 px-4 py-3">
      <p className="text-[10px] tracking-[0.12em] uppercase text-muted">Last sync from this page</p>
      <p className="mt-1.5 text-[12px] leading-5 text-ink">{parts.join(' · ') || 'Sync finished.'}</p>
      {warnings.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer text-[11px] tracking-[0.06em] uppercase text-accent">
            {warnings.length} {warnings.length === 1 ? 'warning' : 'warnings'}
          </summary>
          <ul className="mt-2 flex flex-col gap-1.5">
            {warnings.map((warning, index) => (
              <li key={index} className="text-[11px] leading-5 break-words text-muted">
                <span className="text-ink">{warning.repository ?? 'Unknown repository'}</span>
                {warning.category ? ` · ${githubTypeLabel(warning.category)}` : ''}
                {warning.error ? ` · ${warning.error.split('\n')[0]}` : ''}
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  )
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'border px-2.5 py-1 text-[10px] tracking-[0.1em] uppercase cursor-pointer',
        active ? 'border-accent text-accent' : 'border-line text-muted hover:text-ink',
      )}
    >
      {children}
    </button>
  )
}
