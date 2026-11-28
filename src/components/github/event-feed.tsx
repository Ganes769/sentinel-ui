import { ArrowUpRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { formatRelative, formatTimestamp, titleCaseStatus } from '@/lib/format'
import { githubEventBadgeClass, githubStatusClass, githubTypeLabel } from '@/lib/github'
import { cn } from '@/lib/utils'
import type { GithubEvent } from '@/services/api'

export function GithubEventFeed({ events, emptyLabel }: { events: GithubEvent[]; emptyLabel: string }) {
  if (events.length === 0) {
    return (
      <p className="px-4 py-10 text-center text-[12px] tracking-[0.08em] uppercase text-muted">
        {emptyLabel}
      </p>
    )
  }

  return (
    <ul>
      {events.map((event) => {
        const happenedAt = event.created_at_github ?? event.created_at
        const title = event.title.trim()
        // Commit bodies repeat the subject line, so only show what comes after it.
        const rawBody = event.body?.trim() ?? ''
        const body = rawBody.startsWith(title) ? rawBody.slice(title.length).trim() : rawBody
        return (
          <li key={event.id} className="border-t border-line px-4 py-3.5 first:border-t-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Badge className={githubEventBadgeClass(event.event_type)}>
                {githubTypeLabel(event.event_type)}
              </Badge>
              <span className="text-[10px] tracking-[0.08em] uppercase text-muted">{event.repo_full_name}</span>
              {event.status && (
                <span
                  className={cn('text-[10px] tracking-[0.08em] uppercase', githubStatusClass(event.status))}
                >
                  {titleCaseStatus(event.status)}
                </span>
              )}
              <time
                dateTime={happenedAt}
                title={formatTimestamp(happenedAt)}
                className="ml-auto text-[10px] tracking-[0.08em] uppercase text-muted"
              >
                {formatRelative(happenedAt)}
              </time>
            </div>
            {event.url ? (
              <a
                href={event.url}
                target="_blank"
                rel="noreferrer"
                className="group mt-1.5 inline-flex max-w-full items-start gap-1 text-[13px] font-medium tracking-[-0.01em] text-ink hover:text-accent"
              >
                <span className="min-w-0 break-words">{event.title}</span>
                <ArrowUpRight className="mt-1 size-3 shrink-0 text-muted group-hover:text-accent" />
              </a>
            ) : (
              <p className="mt-1.5 text-[13px] font-medium tracking-[-0.01em] break-words">{event.title}</p>
            )}
            {body && (
              <p className="mt-1 line-clamp-2 text-[12px] leading-5 break-words text-muted">{body}</p>
            )}
          </li>
        )
      })}
    </ul>
  )
}
