import { motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { useApp } from '@/context/app-context'
import { useSentinelData } from '@/context/sentinel-data'
import { sources as catalog } from '@/data/mock'
import { formatRelative } from '@/lib/format'
import { categoryColor, sourceStatusMeta } from '@/lib/presentation'
import {
  isLiveSource,
  liveSourceApiName,
  readSourceEnabled,
  withEnabledStatus,
  writeSourceEnabled,
  type LiveSourceId,
} from '@/lib/source-preferences'
import { cn } from '@/lib/utils'
import type { Source } from '@/types'

export function SourcesPage() {
  const [params] = useSearchParams()
  const { notify } = useApp()
  const { discoveries } = useSentinelData()
  const qParam = params.get('q') ?? ''
  const [trackedParam, setTrackedParam] = useState(qParam)
  const [queryOverride, setQueryOverride] = useState<string | null>(null)
  const [enabledMap, setEnabledMap] = useState<Record<string, boolean>>(readSourceEnabled)

  if (qParam !== trackedParam) {
    setTrackedParam(qParam)
    setQueryOverride(qParam)
  }
  const query = queryOverride ?? qParam

  const liveCounts = useMemo(() => {
    const counts: Record<LiveSourceId, number> = { openai: 0, arxiv: 0 }
    for (const item of discoveries.data?.discoveries ?? []) {
      const name = item.source_name.toLowerCase()
      if (name === liveSourceApiName.openai.toLowerCase() || name === 'openai_news') {
        counts.openai += 1
      } else if (name === 'arxiv' || name === liveSourceApiName.arxiv.toLowerCase()) {
        counts.arxiv += 1
      }
    }
    return counts
  }, [discoveries.data])

  const latestBySource = useMemo(() => {
    const latest: Partial<Record<LiveSourceId, string>> = {}
    for (const item of discoveries.data?.discoveries ?? []) {
      const name = item.source_name.toLowerCase()
      let id: LiveSourceId | null = null
      if (name === 'openai_news') id = 'openai'
      if (name === 'arxiv') id = 'arxiv'
      if (!id) continue
      const stamp = item.discovered_at || item.published_at
      if (!latest[id] || new Date(stamp).getTime() > new Date(latest[id]!).getTime()) {
        latest[id] = stamp
      }
    }
    return latest
  }, [discoveries.data])

  const items = useMemo(
    () =>
      catalog.map((source) => {
        const enabled = enabledMap[source.id] ?? source.status !== 'paused'
        const liveSignals = isLiveSource(source.id) ? liveCounts[source.id] : undefined
        return withEnabledStatus(source, enabled, liveSignals)
      }),
    [enabledMap, liveCounts],
  )

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter((item) => `${item.name} ${item.kind} ${item.category}`.toLowerCase().includes(q))
  }, [items, query])

  const enabledCount = items.filter((item) => item.status !== 'paused').length
  const liveEnabled = (['openai', 'arxiv'] as const).filter((id) => enabledMap[id] !== false).length

  function toggle(source: Source, checked: boolean) {
    setEnabledMap((current) => {
      const next = { ...current, [source.id]: checked }
      writeSourceEnabled(next)
      return next
    })
    notify(
      checked
        ? `${source.name} enabled`
        : `${source.name} disabled`,
    )
  }

  return (
    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[clamp(24px,3vw,32px)] font-semibold tracking-[-0.03em]">Sources</h1>
          <p className="mt-1.5 max-w-xl text-[13px] leading-6 text-muted">
            Enable or disable what Sentinel watches. {enabledCount} of {items.length} are on.
            OpenAI news and arXiv are the live monitors ({liveEnabled}/2 enabled). Other sources are saved on
            this device until a sources API exists.
          </p>
        </div>
        <input
          value={query}
          onChange={(event) => setQueryOverride(event.target.value)}
          placeholder="Search sources"
          aria-label="Search sources"
          className="h-8 w-full max-w-xs border border-line bg-transparent px-3 text-[12px] outline-none placeholder:text-muted focus:border-accent"
        />
      </header>

      {visible.length === 0 ? (
        <p className="text-[12px] text-muted">No sources match that search.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((source) => {
            const enabled = source.status !== 'paused'
            const live = isLiveSource(source.id)
            const lastLive = live ? latestBySource[source.id as LiveSourceId] : undefined
            return (
              <Card
                key={source.id}
                className={cn('p-4 transition-colors', !enabled && 'opacity-70')}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] tracking-[0.12em] text-muted uppercase">{source.kind}</p>
                    <h2 className="mt-1 text-[13px] font-medium">{source.name}</h2>
                  </div>
                  <Switch
                    checked={enabled}
                    onCheckedChange={(checked) => toggle(source, checked)}
                    aria-label={`${enabled ? 'Disable' : 'Enable'} ${source.name}`}
                  />
                </div>

                <p className="mt-3 text-[10px] tracking-[0.1em] uppercase text-muted">
                  {live ? 'Live monitor' : 'Saved on this device'}
                  {' · '}
                  {enabled ? 'Enabled' : 'Disabled'}
                </p>

                <div className="mt-4 flex items-center justify-between text-[11px]">
                  <span className={sourceStatusMeta[source.status].className}>
                    {enabled ? sourceStatusMeta[source.status].label : 'Disabled'}
                  </span>
                  <span className="text-muted">
                    {source.signals} {live ? 'discoveries' : 'signals'}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between text-[10px] tracking-[0.08em] uppercase text-muted">
                  <span>{source.cadence}</span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-1.5" style={{ background: categoryColor[source.category] }} />
                    {source.category}
                  </span>
                </div>

                <p className="mt-2 text-[10px] tracking-[0.08em] uppercase text-muted">
                  {lastLive ? `Last discovery ${formatRelative(lastLive)}` : `Last sync ${source.lastSync}`}
                </p>
              </Card>
            )
          })}
        </div>
      )}
    </motion.div>
  )
}
