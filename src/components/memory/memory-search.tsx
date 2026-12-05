import { Search, X } from 'lucide-react'
import { useState } from 'react'
import { LoadError, LoadingLine } from '@/components/intelligence/load-state'
import { SourceBadge } from '@/components/intelligence/source-badge'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { formatMatch, formatTimestamp } from '@/lib/format'
import { importanceMeta } from '@/lib/presentation'
import { useMemorySearch, type MemoryRow } from '@/lib/use-memory-search'
import { cn } from '@/lib/utils'
import type { Importance } from '@/services/api'

function isImportance(value: unknown): value is Importance {
  return value === 'high' || value === 'medium' || value === 'low'
}

export function MemorySearch() {
  const [query, setQuery] = useState('')
  const { items, itemsFor, loading, error, mode, stale, retry } = useMemorySearch(query)
  const firstLoad = itemsFor === null

  return (
    <section aria-labelledby="memory-search-heading">
      <div className="mb-3 flex flex-wrap items-baseline gap-2">
        <h2 id="memory-search-heading" className="text-[10px] tracking-[0.12em] uppercase text-muted">
          Search memory
        </h2>
        {!firstLoad && !error && (
          <span className="text-[10px] tracking-[0.08em] uppercase text-muted">
            {mode === 'search' ? `${items.length} matches` : `${items.length} recent discoveries`}
          </span>
        )}
      </div>

      <label className="relative mb-3 block">
        <span className="sr-only">Search everything Sentinel remembers</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by meaning, e.g. “prompt injection defenses”"
          className="h-9 w-full border border-line bg-transparent pr-9 pl-9 text-[12px] outline-none placeholder:text-muted focus:border-accent [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setQuery('')}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-muted hover:text-ink"
          >
            <X className="size-3.5" />
          </button>
        )}
      </label>

      {loading && (
        <div className="mb-2">
          <LoadingLine label={mode === 'search' ? 'Searching memory…' : 'Loading recent memories…'} />
        </div>
      )}

      {error && firstLoad && <LoadError message={error} onRetry={retry} />}
      {error && !firstLoad && (
        <div role="alert" className="mb-2 flex flex-wrap items-center gap-3 border border-line px-3 py-2">
          <span className="text-[12px] text-ink">
            <span className="mr-2 inline-block size-1.5 bg-accent align-middle" />
            {error}
          </span>
          <button
            type="button"
            onClick={retry}
            className="cursor-pointer text-[10px] tracking-[0.1em] uppercase text-muted hover:text-ink"
          >
            Retry
          </button>
        </div>
      )}

      {!firstLoad && !loading && !error && items.length === 0 && (
        <p className="border border-line px-4 py-8 text-center text-[12px] tracking-[0.08em] uppercase text-muted">
          {mode === 'search' ? 'Nothing in memory matches that yet.' : 'Memory is empty. Discoveries will appear here once saved.'}
        </p>
      )}

      {items.length > 0 && (
        <ul className={cn('space-y-2 transition-opacity', stale && 'opacity-50')}>
          {items.map((item) => (
            <li key={`${item.kind}-${item.id}`}>
              <MemoryCard item={item} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function MemoryCard({ item }: { item: MemoryRow }) {
  const url = typeof item.metadata?.url === 'string' ? item.metadata.url : null
  const importance = isImportance(item.metadata?.importance) ? importanceMeta[item.metadata.importance] : null
  // published_at can come as "2026-12-03 14:00:00+00:00"; Safari needs the ISO "T".
  const date = (item.metadata?.published_at || item.created_at)?.replace(/^(\d{4}-\d{2}-\d{2}) /, '$1T')

  return (
    <Card className="px-4 py-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <SourceBadge source={item.source_name} />
        {importance && <Badge className={importance.badge}>{importance.label}</Badge>}
        <span className="text-[10px] tracking-[0.08em] uppercase text-muted">{formatTimestamp(date)}</span>
        {typeof item.similarity === 'number' && (
          <span className="ml-auto text-[10px] tracking-[0.08em] uppercase text-accent tabular-nums">
            {formatMatch(item.similarity)}
          </span>
        )}
      </div>
      <h3 className="mt-1.5 text-[13px] font-medium tracking-[-0.01em] text-ink">
        {url ? (
          <a href={url} target="_blank" rel="noreferrer" className="hover:text-accent">
            {item.title}
          </a>
        ) : (
          item.title
        )}
      </h3>
      <p className="mt-1 line-clamp-2 max-w-3xl text-[12px] leading-5 text-muted">{item.content}</p>
    </Card>
  )
}
