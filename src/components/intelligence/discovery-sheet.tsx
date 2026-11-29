import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { useApp } from '@/context/app-context'
import { useSentinelData } from '@/context/sentinel-data'
import { discoveryCategoryLabel, githubDiscoveryKind } from '@/lib/discoveries'
import { formatRelevance, formatSourceName, formatTimestamp } from '@/lib/format'
import { githubEventBadgeClass, githubTypeLabel } from '@/lib/github'
import { categoryColor, importanceMeta } from '@/lib/presentation'
import { cn } from '@/lib/utils'
import type { Category } from '@/types'

export function DiscoverySheet() {
  const { selectedDiscovery, setSelectedDiscovery, addMemory } = useApp()
  const { themeName } = useSentinelData()
  const discovery = selectedDiscovery

  const themes = discovery?.theme_ids.map((id) => themeName(id)) ?? []
  const githubKind = discovery ? githubDiscoveryKind(discovery.source_name) : null
  const category = discovery ? discoveryCategoryLabel(discovery) : null
  const relevance = discovery ? Math.min(100, Math.round(discovery.relevance_score * (discovery.relevance_score <= 1 ? 100 : 1))) : 0
  const barColor = discovery
    ? categoryColor[discovery.category as Category] ?? '#A8A79E'
    : '#A8A79E'

  return (
    <Sheet
      open={discovery !== null}
      onOpenChange={(open) => {
        if (!open) setSelectedDiscovery(null)
      }}
      title="Discovery"
      description={discovery ? formatTimestamp(discovery.published_at) : undefined}
    >
      {discovery && (
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={importanceMeta[discovery.importance].badge}>
              {importanceMeta[discovery.importance].label}
            </Badge>
            {githubKind !== null && (
              <Badge className={githubEventBadgeClass(githubKind)}>GitHub · {githubTypeLabel(githubKind)}</Badge>
            )}
            {category && <Badge className="border-line text-muted">{category}</Badge>}
            <span className="text-[11px] tracking-[0.08em] uppercase text-muted">
              {formatRelevance(discovery.relevance_score)} relevance
            </span>
          </div>
          <h2 className="mt-3 text-[18px] leading-6 font-semibold tracking-[-0.03em]">{discovery.title}</h2>
          <p className="mt-2 text-[13px] leading-6 text-muted">{discovery.summary}</p>

          <div className="mt-5 h-px overflow-hidden bg-line">
            <div className="h-full" style={{ width: `${relevance}%`, background: barColor }} />
          </div>

          {themes.length > 0 && (
            <section className="mt-6">
              <h3 className="text-[10px] font-medium tracking-[0.16em] text-muted uppercase">Themes</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {themes.map((name) => (
                  <Badge key={name} className="border-line text-muted">
                    {name}
                  </Badge>
                ))}
              </div>
            </section>
          )}

          {discovery.what_happened && discovery.what_happened !== discovery.summary && (
            <section className="mt-6">
              <h3 className="text-[10px] font-medium tracking-[0.16em] text-muted uppercase">What happened</h3>
              <p className="mt-2 text-[13px] leading-6 text-ink">{discovery.what_happened}</p>
            </section>
          )}

          <section className="mt-6">
            <h3 className="text-[10px] font-medium tracking-[0.16em] text-muted uppercase">Why it matters</h3>
            <p className="mt-2 text-[13px] leading-6 text-ink">{discovery.why_it_matters}</p>
          </section>

          <p className="mt-4 text-[10px] tracking-[0.1em] uppercase text-muted">
            {formatSourceName(discovery.source_name)} · Published {formatTimestamp(discovery.published_at)} · Discovered{' '}
            {formatTimestamp(discovery.discovered_at)}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <Button
              onClick={() =>
                addMemory(
                  discovery.title,
                  `${discovery.why_it_matters} Source: ${formatSourceName(discovery.source_name)}.`,
                )
              }
            >
              Save to memory
            </Button>
            <a
              href={discovery.url}
              target="_blank"
              rel="noreferrer"
              className={cn(buttonVariants({ variant: 'secondary' }))}
            >
              {githubKind !== null ? 'Open on GitHub' : 'Open source'}
            </a>
          </div>
        </div>
      )}
    </Sheet>
  )
}
