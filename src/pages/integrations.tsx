import { motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ComingSoonSheet } from '@/components/integrations/coming-soon-sheet'
import { IntegrationCard, type IntegrationLiveState } from '@/components/integrations/integration-card'
import { IntegrationConfigSheet } from '@/components/integrations/integration-config-sheet'
import { Button } from '@/components/ui/button'
import { useApp } from '@/context/app-context'
import { useSession } from '@/context/session'
import {
  createInitialIntegrationState,
  integrationsCatalog,
  type IntegrationDefinition,
  type IntegrationId,
  type IntegrationRuntimeState,
  type IntegrationStatus,
} from '@/data/integrations'
import { formatRelative } from '@/lib/format'
import { useGithubOverview } from '@/lib/use-github-overview'
import { useGmailConnection } from '@/lib/use-gmail-connection'
import { gmailConnectErrorMessage } from '@/services/api'

function resolveStatus(
  definition: IntegrationDefinition,
  enabled: boolean,
  previous: IntegrationStatus,
): IntegrationStatus {
  if (!enabled) {
    if (previous === 'monitoring' || previous === 'paused') return 'paused'
    return definition.initialStatus
  }
  return 'monitoring'
}

export function IntegrationsPage() {
  const { notify } = useApp()
  const navigate = useNavigate()
  // GitHub is the one integration with a backend, so its card shows the real overview.
  const github = useGithubOverview({ eventsLimit: 1, category: null })
  const { session, error: sessionError } = useSession()
  const signedOut = session?.authenticated === false
  const gmail = useGmailConnection(session?.authenticated === true)
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [states, setStates] = useState(createInitialIntegrationState)
  const [configId, setConfigId] = useState<IntegrationId | null>(null)
  const [comingSoonId, setComingSoonId] = useState<IntegrationId | null>(null)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return integrationsCatalog
    return integrationsCatalog.filter((item) =>
      `${item.name} ${item.category} ${item.description}`.toLowerCase().includes(q),
    )
  }, [query])

  const configDefinition = integrationsCatalog.find((item) => item.id === configId) ?? null
  const comingSoonDefinition = integrationsCatalog.find((item) => item.id === comingSoonId) ?? null
  const monitoringCount = Object.values(states).filter((item) => item.enabled).length
  // GitHub and Gmail are real; the rest are placeholders.
  const placeholderCount = integrationsCatalog.length - 2

  // The Gmail OAuth callback redirects back here with ?integration=gmail&status=…
  useEffect(() => {
    if (searchParams.get('integration') !== 'gmail') return
    const reason = searchParams.get('reason') ?? ''
    notify(
      searchParams.get('status') === 'connected'
        ? 'Gmail connected'
        : (gmailConnectErrorMessage[reason] ?? 'Gmail could not be connected. Please try again.'),
    )
    setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams, notify])

  const githubStat = (value: number | undefined) => (value === undefined ? '—' : String(value))
  const githubLive: IntegrationLiveState = {
    badgeLabel: github.data
      ? github.data.settings.enabled
        ? 'Monitoring'
        : 'Monitoring Paused'
      : github.loading
        ? 'Checking'
        : 'Unavailable',
    badgeClass: github.data?.settings.enabled ? 'border-accent/40 text-accent' : 'border-line text-muted',
    stats: [
      { id: 'repos', label: 'Repositories monitored', value: githubStat(github.data?.stats.repositories_monitored) },
      { id: 'releases', label: 'New releases', value: githubStat(github.data?.stats.new_releases) },
      { id: 'issues', label: 'Open issues', value: githubStat(github.data?.stats.open_issues) },
      { id: 'ci', label: 'Failed CI workflows', value: githubStat(github.data?.stats.failed_ci_workflows) },
    ],
    note: github.data
      ? github.data.settings.last_sync_at
        ? `Live from the backend · Last sync ${formatRelative(github.data.settings.last_sync_at)}`
        : 'Live from the backend · Never synced'
      : github.loading
        ? 'Loading from the backend…'
        : (github.error ?? 'Could not load GitHub monitoring.'),
    onOpen: () => navigate('/integrations/github'),
  }

  // Nothing about the account is shown once signed out.
  const gmailConnection = signedOut ? null : gmail.connection
  const gmailError = session ? gmail.error : sessionError
  const gmailLoading = gmail.loading && !gmailError
  const gmailStatus = gmailConnection?.status ?? null
  const gmailConnected = gmailStatus === 'connected'
  const gmailConnectable = gmailConnection?.connectable !== false

  async function disconnectGmailAccount() {
    const problem = await gmail.disconnect()
    notify(problem ? `Gmail was not disconnected. ${problem}` : 'Gmail disconnected and access revoked')
  }

  const gmailLive: IntegrationLiveState = {
    badgeLabel: signedOut
      ? 'Signed Out'
      : gmailLoading
        ? 'Checking'
        : gmailError && !gmailConnection
          ? 'Unavailable'
          : gmailConnected
            ? 'Connected'
            : gmailStatus === 'reconnect_required'
              ? 'Reconnect Needed'
              : 'Not Connected',
    badgeClass: gmailConnected
      ? 'border-accent/40 text-accent'
      : gmailStatus === 'reconnect_required'
        ? 'border-line text-ink'
        : 'border-line text-muted',
    stats: [
      { id: 'account', label: 'Connected account', value: gmailConnection?.account_email ?? '—' },
      { id: 'access', label: 'Access', value: gmailConnected ? 'Read · Compose' : '—' },
    ],
    note: signedOut
      ? 'Sign in to see and use your Gmail connection'
      : gmailLoading
        ? 'Loading from the backend…'
        : gmailError && !gmailConnection
          ? gmailError
          : !gmailConnectable
            ? 'Google sign-in is not configured on the server'
            : gmailStatus === 'reconnect_required'
              ? 'Google access expired or was revoked · Reconnect to continue'
              : gmailConnected
                ? 'Connected through Google OAuth · Tokens stay on the server'
                : 'Connect with Google to let Sentinel work with your mail',
    onOpen: () => navigate('/integrations/gmail'),
    actions: signedOut ? (
      <Button size="sm" onClick={() => navigate('/integrations/gmail')}>
        Sign in
      </Button>
    ) : (
      <>
        {gmailConnected && (
          <Button size="sm" onClick={() => navigate('/integrations/gmail')}>
            Open Gmail
          </Button>
        )}
        <Button variant="secondary" size="sm" onClick={() => setConfigId('gmail')}>
          Configure
        </Button>
        {gmailConnected ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void disconnectGmailAccount()}
            disabled={gmail.busy !== null}
          >
            {gmail.busy === 'disconnecting' ? 'Disconnecting…' : 'Disconnect Gmail'}
          </Button>
        ) : (
          <Button
            size="sm"
            onClick={gmail.connect}
            disabled={gmailLoading || gmail.busy !== null || !gmailConnectable}
          >
            {gmail.busy === 'connecting'
              ? 'Redirecting…'
              : gmailStatus === 'reconnect_required'
                ? 'Reconnect Gmail'
                : 'Connect Gmail'}
          </Button>
        )}
      </>
    ),
  }

  function setEnabled(id: IntegrationId, enabled: boolean) {
    setStates((current) => {
      const previous = current[id]
      const status = resolveStatus(
        integrationsCatalog.find((item) => item.id === id)!,
        enabled,
        previous.status,
      )
      return {
        ...current,
        [id]: { ...previous, enabled, status },
      }
    })
    const name = integrationsCatalog.find((item) => item.id === id)?.name ?? 'Integration'
    notify(enabled ? `${name} monitoring enabled on this device` : `${name} monitoring paused`)
  }

  function saveConfig(id: IntegrationId, next: IntegrationRuntimeState) {
    const definition = integrationsCatalog.find((item) => item.id === id)!
    const status = next.enabled
      ? ('monitoring' as const)
      : next.status === 'monitoring'
        ? ('paused' as const)
        : definition.initialStatus
    setStates((current) => ({
      ...current,
      [id]: { ...next, status },
    }))
    notify(`${definition.name} preferences saved on this device`)
  }

  return (
    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[clamp(24px,3vw,32px)] font-semibold tracking-[-0.03em]">
            Personal Integrations
          </h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-6 text-muted">
            GitHub and Gmail are live from the Sentinel backend. Calendar, jobs, fintech, and weather
            are placeholder controls that do not connect to a real account yet. {monitoringCount} of{' '}
            {placeholderCount} placeholders marked for monitoring on this device.
          </p>
        </div>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search integrations"
          aria-label="Search integrations"
          className="h-8 w-full max-w-xs border border-line bg-transparent px-3 text-[12px] outline-none placeholder:text-muted focus:border-accent"
        />
      </header>

      {visible.length === 0 ? (
        <p className="text-[12px] text-muted">No integrations match that search.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((definition) => (
            <IntegrationCard
              key={definition.id}
              definition={definition}
              state={states[definition.id]}
              onToggleEnabled={(enabled) => setEnabled(definition.id, enabled)}
              onConfigure={() => setConfigId(definition.id)}
              onConnect={() => setComingSoonId(definition.id)}
              live={
                definition.id === 'github'
                  ? githubLive
                  : definition.id === 'gmail'
                    ? gmailLive
                    : undefined
              }
            />
          ))}
        </div>
      )}

      <IntegrationConfigSheet
        open={configId !== null}
        onOpenChange={(open) => {
          if (!open) setConfigId(null)
        }}
        definition={configDefinition}
        state={configId ? states[configId] : null}
        onSave={(next) => {
          if (configId) saveConfig(configId, next)
        }}
        onConnect={() => {
          if (!configId) return
          setConfigId(null)
          if (configId === 'gmail') {
            if (signedOut) navigate('/integrations/gmail')
            else if (!gmailConnected) gmail.connect()
            return
          }
          setComingSoonId(configId)
        }}
      />

      <ComingSoonSheet
        open={comingSoonId !== null}
        onOpenChange={(open) => {
          if (!open) setComingSoonId(null)
        }}
        definition={comingSoonDefinition}
      />
    </motion.div>
  )
}
