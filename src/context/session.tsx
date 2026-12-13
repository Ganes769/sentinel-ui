import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { apiDetailMessage, getSession, signIn, signOut, type Session } from '@/services/api'

type SessionContextValue = {
  /** Null until the API has answered. */
  session: Session | null
  error: string | null
  refresh: () => Promise<void>
  /** Both resolve to an error message, or null on success. */
  login: (password: string) => Promise<string | null>
  logout: () => Promise<string | null>
}

const SessionContext = createContext<SessionContextValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [error, setError] = useState<string | null>(null)

  const apply = useCallback(
    (request: Promise<Session>): Promise<string | null> =>
      request.then(
        (next) => {
          setSession(next)
          setError(null)
          return null
        },
        (problem: unknown) => apiDetailMessage(problem),
      ),
    [],
  )

  const refresh = useCallback(() => apply(getSession()).then(setError), [apply])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const value = useMemo<SessionContextValue>(
    () => ({
      session,
      error,
      refresh,
      login: (password) => apply(signIn(password)),
      logout: () => apply(signOut()),
    }),
    [session, error, refresh, apply],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  const context = useContext(SessionContext)
  if (!context) throw new Error('useSession must be used within SessionProvider')
  return context
}
