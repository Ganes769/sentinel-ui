import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  apiErrorMessage,
  getActivity,
  getAgentStatus,
  getDiscoveries,
  getThemes,
  type ActivityResponse,
  type AgentStatusResponse,
  type DiscoveriesResponse,
  type ThemesResponse,
} from '@/services/api'

/** Poll often enough that Celery saves show without a hard refresh. */
export const POLL_INTERVAL_MS = 15_000

type PollState<T> = {
  data: T | null
  error: string | null
  loading: boolean
  updatedAt: number | null
}

type SentinelDataValue = {
  discoveries: PollState<DiscoveriesResponse>
  agent: PollState<AgentStatusResponse>
  themes: PollState<ThemesResponse>
  activity: PollState<ActivityResponse>
  themeName: (id: number) => string
  refresh: () => void
}

const SentinelDataContext = createContext<SentinelDataValue | null>(null)

function idle<T>(): PollState<T> {
  return { data: null, error: null, loading: true, updatedAt: null }
}

function applyResult<T>(current: PollState<T>, result: PromiseSettledResult<T>): PollState<T> {
  if (result.status === 'fulfilled') {
    return { data: result.value, error: null, loading: false, updatedAt: Date.now() }
  }
  return {
    data: current.data,
    error: apiErrorMessage(result.reason),
    loading: false,
    updatedAt: current.updatedAt,
  }
}

export function SentinelDataProvider({ children }: { children: ReactNode }) {
  const [discoveries, setDiscoveries] = useState<PollState<DiscoveriesResponse>>(idle)
  const [agent, setAgent] = useState<PollState<AgentStatusResponse>>(idle)
  const [themes, setThemes] = useState<PollState<ThemesResponse>>(idle)
  const [activity, setActivity] = useState<PollState<ActivityResponse>>(idle)
  const requestId = useRef(0)

  const load = useCallback(() => {
    const id = ++requestId.current
    void Promise.allSettled([
      getDiscoveries(50),
      getAgentStatus(),
      getThemes(),
      getActivity(50),
    ]).then(([discoveryResult, agentResult, themeResult, activityResult]) => {
      // Ignore stale responses if a newer refresh already started.
      if (id !== requestId.current) return
      setDiscoveries((current) => applyResult(current, discoveryResult))
      setAgent((current) => applyResult(current, agentResult))
      setThemes((current) => applyResult(current, themeResult))
      setActivity((current) => applyResult(current, activityResult))
    })
  }, [])

  useEffect(() => {
    load()
    const interval = window.setInterval(load, POLL_INTERVAL_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') load()
    }
    const onFocus = () => load()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onFocus)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onFocus)
    }
  }, [load])

  const themeName = useCallback(
    (id: number) => themes.data?.themes.find((theme) => theme.id === id)?.name ?? `Theme ${id}`,
    [themes.data],
  )

  const value = useMemo<SentinelDataValue>(
    () => ({ discoveries, agent, themes, activity, themeName, refresh: load }),
    [discoveries, agent, themes, activity, themeName, load],
  )

  return <SentinelDataContext.Provider value={value}>{children}</SentinelDataContext.Provider>
}

export function useSentinelData() {
  const context = useContext(SentinelDataContext)
  if (!context) throw new Error('useSentinelData must be used within SentinelDataProvider')
  return context
}
