import type { GithubCategoryKey, GithubEventCategory, GithubFrequency } from '@/services/api'

export const githubFrequencyLabel: Record<GithubFrequency, string> = {
  15: 'Every 15 min',
  60: 'Every hour',
  360: 'Every 6 hours',
  1440: 'Daily',
}

export const githubCategoryLabel: Record<GithubCategoryKey, string> = {
  repositories: 'Repositories',
  releases: 'Releases',
  commits: 'Commits',
  issues: 'Issues',
  pull_requests: 'Pull requests',
  ci_failures: 'CI failures',
  security_advisories: 'Security advisories',
}

export const githubEventCategoryLabel: Record<GithubEventCategory, string> = {
  ci_failure: 'CI failures',
  release: 'Releases',
  issue: 'Issues',
  pull_request: 'Pull requests',
  security_advisory: 'Security advisories',
  commit: 'Commits',
}

const eventTypeLabels: Record<string, string> = {
  release: 'Release',
  issue: 'Issue',
  ci_failure: 'CI failure',
  commit: 'Commit',
  pull_request: 'Pull request',
  security_advisory: 'Security advisory',
}

/** Readable label for an event_type or category key, including ones not listed above. */
export function githubTypeLabel(value: string): string {
  const known =
    eventTypeLabels[value] ?? (githubCategoryLabel as Record<string, string | undefined>)[value]
  if (known) return known
  const text = value.replace(/[_-]+/g, ' ').trim()
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : 'Event'
}

export function githubEventBadgeClass(eventType: string): string {
  if (eventType === 'ci_failure' || eventType === 'security_advisory') {
    return 'border-accent/40 bg-transparent text-accent'
  }
  if (eventType === 'commit') return 'border-line bg-transparent text-muted'
  return 'border-line bg-transparent text-ink'
}

export function githubStatusClass(status: string | null): string {
  if (status === 'failure') return 'text-accent'
  if (status === 'open') return 'text-ink'
  return 'text-muted'
}
