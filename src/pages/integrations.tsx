import { motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ComingSoonSheet } from '@/components/integrations/coming-soon-sheet'
import { IntegrationCard, type IntegrationLiveState } from '@/components/integrations/integration-card'
import { IntegrationConfigSheet } from '@/components/integrations/integration-config-sheet'
import { useApp } from '@/context/app-context'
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
  const placeholderCount = integrationsCatalog.length - 1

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
            GitHub is live from the Sentinel backend. Calendar, Gmail, jobs, fintech, and weather are
            placeholder controls that do not connect to a real account yet. {monitoringCount} of{' '}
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
              live={definition.id === 'github' ? githubLive : undefined}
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
