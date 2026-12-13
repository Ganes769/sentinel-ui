import { ArrowUpRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { formatRelative, formatTimestamp } from '@/lib/format'
import { importanceMeta } from '@/lib/presentation'
import type { LabelledEmail } from '@/services/api'

function categoryLabel(category: string): string {
  const text = category.replace(/_/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Links come from email data, so only follow the ones that open Gmail itself. */
function gmailLink(url: string | null): string | null {
  return url?.startsWith('https://mail.google.com/') ? url : null
}

/** The emails behind an answer, with their labels. Arrives most important first. */
export function EmailList({ emails }: { emails: LabelledEmail[] }) {
  return (
    <ul className="border border-line">
      {emails.map((email) => {
        const link = gmailLink(email.url)
        return (
          <li key={email.thread_id} className="border-t border-line px-3.5 py-3 first:border-t-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {email.importance ? (
                <Badge className={importanceMeta[email.importance].badge}>
                  {importanceMeta[email.importance].label}
                </Badge>
              ) : (
                <Badge className="border-line text-muted">Not labelled</Badge>
              )}
              {email.category && (
                <Badge className="border-line text-muted">{categoryLabel(email.category)}</Badge>
              )}
              {email.needs_reply && <Badge className="border-ink/40 text-ink">Needs reply</Badge>}
              {email.date && (
                <time
                  dateTime={email.date}
                  title={formatTimestamp(email.date)}
                  className="ml-auto text-[10px] tracking-[0.08em] uppercase text-muted"
                >
                  {formatRelative(email.date)}
                </time>
              )}
            </div>
            {link ? (
              <a
                href={link}
                target="_blank"
                rel="noreferrer"
                className="group mt-1.5 inline-flex max-w-full items-start gap-1 text-[13px] font-medium text-ink hover:text-accent"
              >
                <span className="min-w-0 break-words">{email.subject}</span>
                <ArrowUpRight className="mt-1 size-3 shrink-0 text-muted group-hover:text-accent" />
              </a>
            ) : (
              <p className="mt-1.5 text-[13px] font-medium break-words text-ink">{email.subject}</p>
            )}
            {email.sender && <p className="text-[12px] leading-5 break-words text-muted">{email.sender}</p>}
            {email.reason && <p className="mt-1 text-[12px] leading-5 break-words text-muted">{email.reason}</p>}
          </li>
        )
      })}
    </ul>
  )
}
