import { Badge } from '@/components/ui/badge'
import { formatSourceName } from '@/lib/format'
import { cn } from '@/lib/utils'

/** Source label for memory and chat results: arXiv, OpenAI news, GitHub, etc. */
export function SourceBadge({ source, className }: { source: string; className?: string }) {
  const github = source.toLowerCase().startsWith('github')
  return (
    <Badge
      className={cn(
        'max-w-[16rem] truncate border-line',
        github ? 'text-ink' : source.toLowerCase().includes('openai') ? 'text-accent' : 'text-muted',
        className,
      )}
      title={source}
    >
      {formatSourceName(source) || 'Unknown'}
    </Badge>
  )
}
