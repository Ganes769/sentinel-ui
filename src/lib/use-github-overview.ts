import { useCallback, useEffect, useRef, useState } from 'react'
import { getGithubOverview, githubErrorMessage, type GithubOverview } from '@/services/api'

export const GITHUB_POLL_INTERVAL_MS = 30_000

type OverviewState = {
  data: GithubOverview | null
  /** The query the data on screen was loaded with. */
  dataKey: string | null
  error: string | null
  loading: boolean
  updatedAt: number | null
}

/**
 * Loads the whole GitHub page from one call to GET /api/v1/github and keeps it
 * fresh while the tab is visible. Changing the limit or category refetches.
 */
export function useGithubOverview({
  eventsLimit,
  category,
}: {
  eventsLimit: number
  category: string | null
}) {
  const [state, setState] = useState<OverviewState>({
    data: null,
    dataKey: null,
    error: null,
    loading: true,
    updatedAt: null,
  })
  const requestId = useRef(0)
  const key = `${eventsLimit}|${category ?? ''}`

  // refresh() reads the query from here, so a refresh that fires after a slow
  // sync or analysis uses the filter on screen now, not the one from when it began.
  const query = useRef({ eventsLimit, category, key })
  useEffect(() => {
    query.current = { eventsLimit, category, key }
  }, [eventsLimit, category, key])

  // A slow action can finish after its page has closed. Nothing is listening then, so skip the request.
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  /** Resolves false only when this request failed. */
  const refresh = useCallback((): Promise<boolean> => {
    if (!mounted.current) return Promise.resolve(true)
    const id = ++requestId.current
    const { eventsLimit, category, key } = query.current
    return getGithubOverview({ eventsLimit, category }).then(
      (data) => {
        // A newer request already started, so let that one decide what shows.
        if (id !== requestId.current) return true
        setState({ data, dataKey: key, error: null, loading: false, updatedAt: Date.now() })
        return true
      },
      (error: unknown) => {
        if (id !== requestId.current) return true
        // Keep the last good data on screen when a refresh fails.
        setState((current) => ({ ...current, error: githubErrorMessage(error), loading: false }))
        return false
      },
    )
  }, [])

  useEffect(() => {
    void refresh()
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh()
    }, GITHUB_POLL_INTERVAL_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
    // Listing key refetches, and restarts the poll timer, when the limit or category changes.
  }, [refresh, key])

  return {
    ...state,
    /** True while the events on screen belong to a previous limit or category. */
    eventsStale: state.data !== null && state.dataKey !== key,
    refresh,
  }
}
