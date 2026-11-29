import { importanceRank } from '@/lib/presentation'
import type { LiveDiscovery } from '@/services/api'

/** Newest first: discovered_at, then higher id (Celery batch ties), then published_at. */
export function compareNewest(a: LiveDiscovery, b: LiveDiscovery) {
  const aDiscovered = new Date(a.discovered_at || a.published_at).getTime()
  const bDiscovered = new Date(b.discovered_at || b.published_at).getTime()
  if (bDiscovered !== aDiscovered) return bDiscovered - aDiscovered
  if (b.id !== a.id) return b.id - a.id
  return new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
}

export function compareByImportance(a: LiveDiscovery, b: LiveDiscovery) {
  const rank = importanceRank[a.importance] - importanceRank[b.importance]
  if (rank !== 0) return rank
  return compareNewest(a, b)
}

export function sortDiscoveries(
  items: LiveDiscovery[],
  sort: 'newest' | 'importance' = 'newest',
) {
  return [...items].sort(sort === 'importance' ? compareByImportance : compareNewest)
}

export function latestDiscoveries(items: LiveDiscovery[], limit = 6) {
  return sortDiscoveries(items, 'newest').slice(0, limit)
}

export type DiscoverySourceGroup = 'news' | 'github'

/**
 * GitHub discoveries are named "github:<event type>", for example
 * "github:ci_failure". Returns the event type, or null for a news source.
 */
export function githubDiscoveryKind(sourceName: string): string | null {
  const match = /^github:(.*)$/i.exec(sourceName.trim())
  return match ? match[1].trim().toLowerCase() : null
}

/** Everything that is not from GitHub counts as news (OpenAI news, arXiv). */
export function discoverySourceGroup(item: Pick<LiveDiscovery, 'source_name'>): DiscoverySourceGroup {
  return githubDiscoveryKind(item.source_name) === null ? 'news' : 'github'
}

/**
 * The category to show beside a discovery. Hidden when there is none, or when a
 * GitHub item's category only repeats its event type, which the badge already shows.
 */
export function discoveryCategoryLabel(item: Pick<LiveDiscovery, 'source_name' | 'category'>): string | null {
  const category = item.category?.trim()
  if (!category) return null
  if (category.toLowerCase() === githubDiscoveryKind(item.source_name)) return null
  return category.replace(/_/g, ' ')
}
