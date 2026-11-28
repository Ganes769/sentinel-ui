import type { Importance } from '@/services/api'
import type { Category, NoticeTone, Severity, SourceStatus } from '@/types'

export const categoryColor: Record<Category, string> = {
  Technology: '#C8F031',
  'AI Research': '#ECEBE4',
  Business: '#75746C',
  Opportunities: '#A8A79E',
}

export const severityMeta: Record<Severity, { label: string; dot: string; badge: string }> = {
  critical: {
    label: 'Critical',
    dot: 'bg-accent',
    badge: 'border-accent/40 bg-transparent text-accent',
  },
  warning: {
    label: 'Warning',
    dot: 'bg-ink',
    badge: 'border-line bg-transparent text-ink',
  },
  notable: {
    label: 'Notable',
    dot: 'bg-muted',
    badge: 'border-line bg-transparent text-muted',
  },
  info: {
    label: 'Signal',
    dot: 'bg-muted',
    badge: 'border-line bg-transparent text-muted',
  },
}

export const importanceMeta: Record<Importance, { label: string; dot: string; badge: string }> = {
  high: {
    label: 'High',
    dot: 'bg-accent',
    badge: 'border-accent/40 bg-transparent text-accent',
  },
  medium: {
    label: 'Medium',
    dot: 'bg-ink',
    badge: 'border-line bg-transparent text-ink',
  },
  low: {
    label: 'Low',
    dot: 'bg-muted',
    badge: 'border-line bg-transparent text-muted',
  },
}

export const importanceRank: Record<Importance, number> = {
  high: 0,
  medium: 1,
  low: 2,
}

export const sourceStatusMeta: Record<SourceStatus, { label: string; className: string }> = {
  healthy: { label: 'Healthy', className: 'text-accent' },
  delayed: { label: 'Delayed', className: 'text-ink' },
  paused: { label: 'Paused', className: 'text-muted' },
}

export const noticeDot: Record<NoticeTone, string> = {
  critical: 'bg-accent',
  warning: 'bg-ink',
  info: 'bg-muted',
}
