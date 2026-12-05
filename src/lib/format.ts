import { githubTypeLabel } from '@/lib/github'

export function formatTimestamp(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatRelative(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return hours === 1 ? '1 hr ago' : `${hours} hr ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return days === 1 ? '1 day ago' : `${days} days ago`
  return formatTimestamp(iso)
}

export function formatRelevance(score: number): string {
  const percent = score <= 1 ? Math.round(score * 100) : Math.round(score)
  return `${percent}%`
}

const sourceTokens: Record<string, string> = {
  openai: 'OpenAI',
  arxiv: 'arXiv',
  github: 'GitHub',
}

export function formatSourceName(name: string): string {
  // GitHub discoveries are named "github:<event type>", e.g. "github:ci_failure".
  const github = /^github:(.*)$/i.exec(name.trim())
  if (github) {
    const label = githubTypeLabel(github[1].trim().toLowerCase())
    return `GitHub ${label.startsWith('CI') ? label : label.charAt(0).toLowerCase() + label.slice(1)}`
  }
  return name
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => sourceTokens[part.toLowerCase()] ?? part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

/** Cosine similarity (0-1) as a whole-number match percentage. */
export function formatMatch(similarity: number): string {
  if (!Number.isFinite(similarity)) return '—'
  return `${Math.round(Math.min(1, Math.max(0, similarity)) * 100)}% match`
}

export function titleCaseStatus(status: string): string {
  if (!status) return 'Unknown'
  return status.charAt(0).toUpperCase() + status.slice(1)
}

export function greeting(date = new Date()): string {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function formatLongDate(date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date)
}
