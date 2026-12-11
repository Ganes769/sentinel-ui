import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import {
  statusBadgeClass,
  statusLabel,
  type IntegrationDefinition,
  type IntegrationRuntimeState,
  type IntegrationStat,
} from '@/data/integrations'
import { cn } from '@/lib/utils'

/** Set for an integration backed by a real API. Replaces the placeholder controls. */
export type IntegrationLiveState = {
  badgeLabel: string
  badgeClass: string
  stats: IntegrationStat[]
  note: string
  onOpen: () => void
  /** Replaces the default "Open monitoring" button, e.g. Connect / Disconnect. */
  actions?: ReactNode
}

export function IntegrationCard({
  definition,
  state,
  onToggleEnabled,
  onConfigure,
  onConnect,
  live,
}: {
  definition: IntegrationDefinition
  state: IntegrationRuntimeState
  onToggleEnabled: (enabled: boolean) => void
  onConfigure: () => void
  onConnect: () => void
  live?: IntegrationLiveState
}) {
  const Icon = definition.icon
  const needsConnect = definition.connectionKind === 'oauth'
  const stats = live ? live.stats : definition.stats

  return (
    <Card
      className={cn(
        'flex h-full flex-col p-4 transition-colors hover:border-ink/25',
        !live && !state.enabled && 'opacity-90',
      )}
    >
      <button
        type="button"
        onClick={live ? live.onOpen : onConfigure}
        className="w-full cursor-pointer text-left"
        aria-label={live ? `Open ${definition.name} monitoring` : `Configure ${definition.name}`}
      >
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center border border-line text-ink">
            <Icon className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[13px] font-medium tracking-[-0.01em]">{definition.name}</h2>
              {live ? (
                <Badge className={live.badgeClass}>{live.badgeLabel}</Badge>
              ) : (
                <Badge className={statusBadgeClass(state.status)}>{statusLabel(state.status)}</Badge>
              )}
            </div>
            <p className="mt-0.5 text-[10px] tracking-[0.12em] uppercase text-muted">
              {definition.category}
            </p>
          </div>
        </div>
        <p className="mt-3 text-[12px] leading-5 text-muted">{definition.description}</p>
        <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-3">
          {stats.map((stat) => (
            <div key={stat.id} className="min-w-0">
              <dt className="text-[10px] tracking-[0.1em] uppercase text-muted">{stat.label}</dt>
              <dd className="mt-1 truncate text-[13px] font-medium tabular-nums text-ink" title={stat.value}>
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </button>

      {live ? (
        <p className="mt-4 border-t border-line pt-3 text-[10px] leading-5 tracking-[0.1em] uppercase text-muted">
          {live.note}
        </p>
      ) : (
        <div
          className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-center gap-2">
            <Switch
              checked={state.enabled}
              onCheckedChange={onToggleEnabled}
              aria-label={`${state.enabled ? 'Pause' : 'Enable'} ${definition.name} monitoring`}
            />
            <span className="text-[10px] tracking-[0.1em] uppercase text-muted">
              {state.enabled ? 'Monitoring on' : 'Monitoring off'}
            </span>
          </div>
        </div>
      )}

      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        {live ? (
          (live.actions ?? (
            <Button size="sm" onClick={live.onOpen}>
              Open monitoring
            </Button>
          ))
        ) : (
          <>
            <Button variant="secondary" size="sm" onClick={onConfigure}>
              Configure
            </Button>
            {needsConnect ? (
              <Button size="sm" onClick={onConnect}>
                Connect
              </Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={onConfigure}>
                Set up
              </Button>
            )}
          </>
        )}
      </div>
    </Card>
  )
}
