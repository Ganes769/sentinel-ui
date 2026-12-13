import { useCallback, useEffect, useRef, useState } from 'react'
import {
  apiDetailMessage,
  disconnectGmail,
  getIntegrations,
  gmailConnectUrl,
  type IntegrationConnection,
} from '@/services/api'

type GmailConnectionState = {
  connection: IntegrationConnection | null
  loading: boolean
  /** A connect redirect or a disconnect is in progress. */
  busy: 'connecting' | 'disconnecting' | null
  error: string | null
}

/**
 * Gmail connection status from the integrations API, plus connect and disconnect
 * actions. Loads nothing until the user is signed in.
 */
export function useGmailConnection(signedIn: boolean) {
  const [state, setState] = useState<GmailConnectionState>({
    connection: null,
    loading: true,
    busy: null,
    error: null,
  })
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const refresh = useCallback(
    (): Promise<void> =>
      getIntegrations().then(
        ({ integrations }) => {
          if (!mounted.current) return
          const connection = integrations.find((item) => item.provider === 'gmail') ?? null
          setState((current) => ({ ...current, connection, loading: false, error: null }))
        },
        (error: unknown) => {
          if (!mounted.current) return
          setState((current) => ({ ...current, loading: false, error: apiDetailMessage(error) }))
        },
      ),
    [],
  )

  useEffect(() => {
    if (signedIn) void refresh()
  }, [refresh, signedIn])

  const connect = useCallback(() => {
    setState((current) => ({ ...current, busy: 'connecting' }))
    // A full-page navigation, so the OAuth cookie and Google's redirect work.
    window.location.assign(gmailConnectUrl())
  }, [])

  /** Resolves to an error message, or null on success. */
  const disconnect = useCallback(async (): Promise<string | null> => {
    setState((current) => ({ ...current, busy: 'disconnecting' }))
    try {
      const connection = await disconnectGmail()
      if (mounted.current) setState((current) => ({ ...current, connection, busy: null, error: null }))
      return null
    } catch (error) {
      const message = apiDetailMessage(error)
      if (mounted.current) setState((current) => ({ ...current, busy: null }))
      return message
    }
  }, [])

  return { ...state, refresh, connect, disconnect }
}
