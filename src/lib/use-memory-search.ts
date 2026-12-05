import { useCallback, useEffect, useRef, useState } from 'react'
import {
  apiDetailMessage,
  listMemories,
  searchMemory,
  type MemoryItem,
  type MemorySearchResult,
} from '@/services/api'

export const MEMORY_SEARCH_DEBOUNCE_MS = 400
const SEARCH_K = 10
const RECENT_LIMIT = 50

export type MemoryRow = MemoryItem & { similarity?: number }

type State = {
  items: MemoryRow[]
  /** The trimmed query the items on screen belong to; '' means recent items. */
  itemsFor: string | null
  /** The request key that last finished, successfully or not. */
  settledKey: string | null
  error: string | null
}

/**
 * Semantic search over Sentinel's memory. An empty query lists recent
 * discoveries; anything else is debounced and sent to /memory/search.
 * Only the latest request may update the screen.
 */
export function useMemorySearch(query: string) {
  const trimmed = query.trim()
  const [state, setState] = useState<State>({ items: [], itemsFor: null, settledKey: null, error: null })
  const [attempt, setAttempt] = useState(0)
  const controller = useRef<AbortController | null>(null)
  // Typing shows the loading state at once (the key changes); the request waits for the pause.
  const key = `${attempt}:${trimmed}`
  const loading = state.settledKey !== key

  useEffect(() => {
    const timer = window.setTimeout(
      () => {
        controller.current?.abort()
        const active = new AbortController()
        controller.current = active
        const load: Promise<MemoryRow[]> = trimmed
          ? searchMemory({ query: trimmed, k: SEARCH_K }, { signal: active.signal }).then(
              (data): MemorySearchResult[] => data.results ?? [],
            )
          : listMemories({ kind: 'discovery', limit: RECENT_LIMIT, signal: active.signal }).then(
              (data) => data.memories ?? [],
            )
        load.then(
          (items) => {
            if (active.signal.aborted) return
            setState({ items, itemsFor: trimmed, settledKey: key, error: null })
          },
          (error: unknown) => {
            if (active.signal.aborted) return
            // Keep whatever was on screen; show the error next to it.
            setState((current) => ({ ...current, settledKey: key, error: apiDetailMessage(error) }))
          },
        )
      },
      // The empty-query listing does not need to wait.
      trimmed ? MEMORY_SEARCH_DEBOUNCE_MS : 0,
    )
    return () => window.clearTimeout(timer)
  }, [trimmed, key])

  useEffect(() => () => controller.current?.abort(), [])

  const retry = useCallback(() => setAttempt((value) => value + 1), [])

  return {
    items: state.items,
    itemsFor: state.itemsFor,
    loading,
    error: loading ? null : state.error,
    mode: trimmed ? ('search' as const) : ('recent' as const),
    /** True while the items on screen are from an older query. */
    stale: state.itemsFor !== null && state.itemsFor !== trimmed,
    retry,
  }
}
