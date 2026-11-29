import { Badge } from '@/components/ui/badge'
import { useApp } from '@/context/app-context'
import { discoveryCategoryLabel, githubDiscoveryKind } from '@/lib/discoveries'
import { formatRelative, formatRelevance, formatSourceName } from '@/lib/format'
import { githubEventBadgeClass, githubTypeLabel } from '@/lib/github'
import { importanceMeta } from '@/lib/presentation'
import { cn } from '@/lib/utils'
import type { LiveDiscovery } from '@/services/api'

export function DiscoveryList({
  items,
  themeName,
  emptyLabel = 'No discoveries match these filters.',
}: {
  items: LiveDiscovery[]
  themeName: (id: number) => string
  emptyLabel?: string
}) {
  const { setSelectedDiscovery, selectedDiscovery } = useApp()

  if (items.length === 0) {
    return (
      <p className="px-4 py-10 text-center text-[12px] tracking-[0.08em] uppercase text-muted">
        {emptyLabel}
      </p>
    )
  }

  return (
    <ul>
      {items.map((item) => {
        const active = selectedDiscovery?.id === item.id
        const themes = item.theme_ids.map((id) => themeName(id))
        const meta = importanceMeta[item.importance]
        const githubKind = githubDiscoveryKind(item.source_name)
        const category = discoveryCategoryLabel(item)
        return (
          <li key={item.id} className="border-t border-line first:border-t-0">
            <div className={cn('flex items-stretch', active && 'bg-white/[0.03]')}>
              <button
                type="button"
                onClick={() => setSelectedDiscovery(item)}
                className="flex min-w-0 flex-1 gap-3 px-4 py-4 text-left transition-colors cursor-pointer hover:bg-white/[0.02]"
              >
                <span className={cn('mt-1.5 size-1.5 shrink-0', meta.dot)} />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <Badge className={meta.badge}>{meta.label}</Badge>
                    {githubKind !== null && (
                      <Badge className={githubEventBadgeClass(githubKind)}>
                        GitHub · {githubTypeLabel(githubKind)}
                      </Badge>
                    )}
                    {category && (
                      <span className="text-[10px] tracking-[0.1em] uppercase text-muted">{category}</span>
                    )}
                    <span className="text-[10px] tracking-[0.08em] uppercase text-muted">
                      Saved {formatRelative(item.discovered_at || item.published_at)}
                    </span>
                  </span>
                  <span className="mt-1.5 block text-[13px] font-medium tracking-[-0.01em] text-ink">
                    {item.title}
                  </span>
                  <span className="mt-1 block text-[12px] leading-5 text-muted">{item.summary}</span>
                  <span className="mt-2 block text-[10px] tracking-[0.08em] uppercase text-muted">
                    {formatSourceName(item.source_name)} · {formatRelevance(item.relevance_score)} relevance
                    {themes.length > 0 ? ` · ${themes.join(', ')}` : ''}
                  </span>
                </span>
              </button>
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="flex shrink-0 items-start px-4 py-4 text-[10px] tracking-[0.1em] uppercase text-muted hover:text-ink"
              >
                Source
              </a>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
