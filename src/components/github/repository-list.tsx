import { ArrowUpRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { formatRelative } from '@/lib/format'
import type { GithubRepository } from '@/services/api'

const numberFormat = new Intl.NumberFormat('en-GB')

export function GithubRepositoryList({ repositories }: { repositories: GithubRepository[] }) {
  if (repositories.length === 0) {
    return (
      <p className="px-4 py-10 text-center text-[12px] tracking-[0.08em] uppercase text-muted">
        No repositories yet. Run a sync to load them.
      </p>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-left text-[12px]">
        <thead>
          <tr className="text-[10px] tracking-[0.1em] uppercase text-muted">
            <th scope="col" className="px-4 py-2.5 font-medium">Repository</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Language</th>
            <th scope="col" className="px-3 py-2.5 text-right font-medium">Stars</th>
            <th scope="col" className="px-3 py-2.5 text-right font-medium">Forks</th>
            <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {repositories.map((repository) => (
            <tr key={repository.id} className="border-t border-line align-top">
              <td className="px-4 py-3">
                <a
                  href={repository.html_url}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-1 text-[13px] font-medium text-ink hover:text-accent"
                >
                  <span className="break-all">{repository.name}</span>
                  <ArrowUpRight className="size-3 shrink-0 text-muted group-hover:text-accent" />
                </a>
                <p className="mt-0.5 text-[11px] leading-5 text-muted">
                  {repository.description || repository.full_name}
                  {repository.github_updated_at
                    ? ` · Updated ${formatRelative(repository.github_updated_at)}`
                    : ''}
                </p>
              </td>
              <td className="px-3 py-3 whitespace-nowrap text-muted">{repository.language ?? '—'}</td>
              <td className="px-3 py-3 text-right tabular-nums">{numberFormat.format(repository.stars)}</td>
              <td className="px-3 py-3 text-right tabular-nums">{numberFormat.format(repository.forks)}</td>
              <td className="px-4 py-3">
                <span className="flex flex-wrap gap-1.5">
                  <Badge
                    className={
                      repository.is_monitored
                        ? 'border-accent/40 bg-transparent text-accent'
                        : 'border-line bg-transparent text-muted'
                    }
                  >
                    {repository.is_monitored ? 'Monitored' : 'Not monitored'}
                  </Badge>
                  {repository.is_private && (
                    <Badge className="border-line bg-transparent text-muted">Private</Badge>
                  )}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
