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
