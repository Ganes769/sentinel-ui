import { motion } from 'framer-motion'
import { RefreshCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DiscoveryList } from '@/components/intelligence/discovery-list'
import { LoadError, LoadingLine } from '@/components/intelligence/load-state'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { POLL_INTERVAL_MS, useSentinelData } from '@/context/sentinel-data'
import { discoverySourceGroup, sortDiscoveries, type DiscoverySourceGroup } from '@/lib/discoveries'
import { formatTimestamp } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Importance } from '@/services/api'

const importanceFilters = ['all', 'high', 'medium', 'low'] as const
type ImportanceFilter = (typeof importanceFilters)[number]
type SortMode = 'newest' | 'importance'
type SourceFilter = 'all' | DiscoverySourceGroup

const sourceFilters: { value: SourceFilter; label: string }[] = [
  { value: 'all', label: 'All sources' },
  { value: 'news', label: 'News' },
  { value: 'github', label: 'GitHub' },
]

function readSource(value: string | null): SourceFilter {
  return value === 'news' || value === 'github' ? value : 'all'
}

function isImportance(value: string | null): value is Importance {
  return value === 'high' || value === 'medium' || value === 'low'
}

function readImportance(value: string | null): ImportanceFilter {
  return isImportance(value) ? value : 'all'
}

function readThemeId(value: string | null): number | 'all' {
  if (!value || value === 'all') return 'all'
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 'all'
}

export function FeedPage() {
  const [params, setParams] = useSearchParams()
  const { discoveries, themes, themeName, refresh } = useSentinelData()
  const [query, setQuery] = useState('')
  const importance = readImportance(params.get('importance'))
  const themeId = readThemeId(params.get('theme'))
  const source = readSource(params.get('source'))
  const [sort, setSort] = useState<SortMode>('newest')

  function patchParams(update: (next: URLSearchParams) => void) {
    const next = new URLSearchParams(params)
    update(next)
    setParams(next, { replace: true })
  }

  function selectImportance(value: ImportanceFilter) {
    patchParams((next) => {
      if (value === 'all') next.delete('importance')
      else next.set('importance', value)
    })
  }

  function selectSource(value: SourceFilter) {
    patchParams((next) => {
      if (value === 'all') next.delete('source')
      else next.set('source', value)
    })
  }

  function selectTheme(value: number | 'all') {
    patchParams((next) => {
      if (value === 'all') next.delete('theme')
      else next.set('theme', String(value))
    })
  }

  function clearFilters() {
    setQuery('')
    setSort('newest')
    setParams({}, { replace: true })
  }

  const total = discoveries.data?.count ?? 0
  const sourceCounts = useMemo(() => {
    const counts: Record<SourceFilter, number> = { all: 0, news: 0, github: 0 }
    for (const item of discoveries.data?.discoveries ?? []) {
      counts.all += 1
      counts[discoverySourceGroup(item)] += 1
    }
    return counts
  }, [discoveries.data])

  const items = useMemo(() => {
    const all = discoveries.data?.discoveries ?? []
    const q = query.trim().toLowerCase()
    const filtered = all.filter((item) => {
      if (source !== 'all' && discoverySourceGroup(item) !== source) return false
      if (importance !== 'all' && item.importance !== importance) return false
      if (themeId !== 'all' && !item.theme_ids.includes(themeId)) return false
      if (
        q &&
        !`${item.title} ${item.summary} ${item.source_name} ${item.category ?? ''}`.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
    return sortDiscoveries(filtered, sort)
  }, [discoveries.data, query, source, importance, themeId, sort])

  const filtersActive =
    source !== 'all' || importance !== 'all' || themeId !== 'all' || query.trim().length > 0
  const waiting = discoveries.loading && !discoveries.data
  const failed = Boolean(discoveries.error) && !discoveries.data
  const activeThemeName = themeId === 'all' ? null : themeName(themeId)

  return (
    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[clamp(24px,3vw,32px)] font-semibold tracking-[-0.03em]">Intelligence Feed</h1>
          <p className="mt-1.5 max-w-xl text-[13px] leading-6 text-muted">
            Live from http://127.0.0.1:8000. Polls every {POLL_INTERVAL_MS / 1000}s. Newest uses discovery id when
            Celery saves a batch together.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <p className="text-[10px] tracking-[0.12em] uppercase text-muted">
            {discoveries.data ? `${discoveries.data.count} discoveries` : 'Discoveries'}
          </p>
          {discoveries.updatedAt && (
            <p className="text-[10px] tracking-[0.08em] uppercase text-muted">
              Updated {formatTimestamp(new Date(discoveries.updatedAt).toISOString())}
            </p>
          )}
          <Button variant="secondary" size="sm" onClick={refresh}>
            <RefreshCw className={cn('size-3.5', discoveries.loading && 'animate-spin')} />
            Refresh now
          </Button>
        </div>
      </header>

      {discoveries.error && discoveries.data && (
        <p className="mb-4 text-[12px] leading-5 text-muted">
          Refresh failed: {discoveries.error} Showing the last successful response.
        </p>
      )}

      <div className="mb-4 flex flex-col gap-3">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter by title, summary, or source"
          aria-label="Filter discoveries"
          className="h-8 w-full max-w-sm border border-line bg-transparent px-3 text-[12px] outline-none placeholder:text-muted focus:border-accent"
        />
        <div role="group" aria-label="Source" className="flex flex-wrap gap-1.5">
          {sourceFilters.map((item) => (
            <FilterChip key={item.value} active={source === item.value} onClick={() => selectSource(item.value)}>
              {discoveries.data ? `${item.label} · ${sourceCounts[item.value]}` : item.label}
            </FilterChip>
          ))}
        </div>
        {themes.loading && !themes.data ? (
          <LoadingLine label="Loading themes…" />
        ) : themes.error && !themes.data ? (
          <p className="text-[12px] text-muted">Theme names could not be loaded. {themes.error}</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            <FilterChip active={themeId === 'all'} onClick={() => selectTheme('all')}>
              All themes
            </FilterChip>
            {themes.data?.themes.map((theme) => (
              <FilterChip key={theme.id} active={themeId === theme.id} onClick={() => selectTheme(theme.id)}>
                {theme.name}
              </FilterChip>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-1.5">
          {importanceFilters.map((item) => (
            <FilterChip key={item} active={importance === item} onClick={() => selectImportance(item)}>
              {item === 'all' ? 'All importance' : item}
            </FilterChip>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <FilterChip active={sort === 'newest'} onClick={() => setSort('newest')}>
            Newest
          </FilterChip>
          <FilterChip active={sort === 'importance'} onClick={() => setSort('importance')}>
            Importance
          </FilterChip>
        </div>
      </div>

      {waiting ? (
        <LoadingLine label="Loading discoveries…" />
      ) : failed ? (
        <LoadError message={discoveries.error ?? 'Could not load discoveries.'} onRetry={refresh} />
      ) : (
        <>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] tracking-[0.12em] uppercase text-muted">
              {filtersActive ? `${items.length} of ${total} shown` : `${items.length} shown`}
              {source !== 'all' ? ` · ${source === 'github' ? 'GitHub' : 'news'} only` : ''}
              {activeThemeName ? ` · theme ${activeThemeName}` : ''}
              {importance !== 'all' ? ` · ${importance}` : ''}
              {query.trim() ? ` · search` : ''}
            </p>
            {filtersActive && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[10px] tracking-[0.1em] uppercase text-accent hover:text-ink cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>
          {themeId !== 'all' && items.length < total && (
            <p className="mb-3 text-[12px] leading-5 text-muted">
              The theme filter hides items that are not tagged {activeThemeName}. Choose All themes to see
              the full feed.
            </p>
          )}
          <Card>
            <DiscoveryList
              items={items}
              themeName={themeName}
              emptyLabel={
                discoveries.data?.count === 0
                  ? 'No discoveries yet. The monitor saves items after the next run.'
                  : source === 'github' && sourceCounts.github === 0
                    ? 'No GitHub discoveries yet. Run Analyze with AI on the GitHub page.'
                    : 'No discoveries match these filters.'
              }
            />
          </Card>
        </>
      )}
    </motion.div>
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
