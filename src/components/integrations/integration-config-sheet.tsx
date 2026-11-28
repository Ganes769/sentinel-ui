import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import {
  statusLabel,
  type IntegrationDefinition,
  type IntegrationRuntimeState,
} from '@/data/integrations'
import { cn } from '@/lib/utils'

export function IntegrationConfigSheet({
  open,
  onOpenChange,
  definition,
  state,
  onSave,
  onConnect,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  definition: IntegrationDefinition | null
  state: IntegrationRuntimeState | null
  onSave: (next: IntegrationRuntimeState) => void
  onConnect: () => void
}) {
  const [draft, setDraft] = useState<IntegrationRuntimeState | null>(state)

  useEffect(() => {
    if (open && state) setDraft(structuredClone(state))
  }, [open, state])

  if (!definition || !draft) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange} title="Configure integration">
        <p className="text-[12px] text-muted">Select an integration to configure.</p>
      </Sheet>
    )
  }

  function toggleChip(groupId: string, option: string, multi?: boolean) {
    setDraft((current) => {
      if (!current) return current
      const existing = current.chips[groupId] ?? []
      const nextValues = multi
        ? existing.includes(option)
          ? existing.filter((item) => item !== option)
          : [...existing, option]
        : [option]
      return {
        ...current,
        chips: { ...current.chips, [groupId]: nextValues },
      }
    })
  }

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={`Configure ${definition.name}`}
      description={`${definition.category} · ${statusLabel(draft.status)}`}
      footer={
        <div className="flex flex-wrap gap-2">
          {definition.connectionKind === 'oauth' && (
            <Button variant="secondary" className="flex-1" onClick={onConnect}>
              Connect account
            </Button>
          )}
          <Button
            className="flex-1"
            onClick={() => {
              onSave(draft)
              onOpenChange(false)
            }}
          >
            Save preferences
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <p className="text-[12px] leading-5 text-muted">{definition.description}</p>

        {definition.readOnlyNote && (
          <p className="border border-line px-3 py-3 text-[12px] leading-5 text-muted">
            {definition.readOnlyNote}
          </p>
        )}
        {definition.privacyNote && (
          <p className="border border-line px-3 py-3 text-[12px] leading-5 text-muted">
            {definition.privacyNote}
          </p>
        )}

        <section>
          <h3 className="text-[10px] font-medium tracking-[0.16em] uppercase text-muted">Stats</h3>
          <dl className="mt-2 grid grid-cols-2 gap-2">
            {definition.stats.map((stat) => (
              <div key={stat.id} className="border border-line px-3 py-2.5">
                <dt className="text-[10px] tracking-[0.1em] uppercase text-muted">{stat.label}</dt>
                <dd className="mt-1 text-[13px] tabular-nums text-ink">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section>
          <h3 className="text-[10px] font-medium tracking-[0.16em] uppercase text-muted">
            Monitoring categories
          </h3>
          <ul className="mt-2 space-y-0">
            {definition.toggles.map((toggle) => (
              <li key={toggle.id} className="flex items-center gap-3 border-t border-line py-3 first:border-t-0">
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] text-ink">{toggle.label}</p>
                </div>
                <Switch
                  checked={draft.toggles[toggle.id] ?? false}
                  onCheckedChange={(checked) =>
                    setDraft((current) =>
                      current
                        ? {
                            ...current,
                            toggles: { ...current.toggles, [toggle.id]: checked },
                          }
                        : current,
                    )
                  }
                  aria-label={toggle.label}
                />
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3 className="mb-2 text-[10px] font-medium tracking-[0.16em] uppercase text-muted">
            Monitoring frequency
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {definition.frequencies.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setDraft((current) => (current ? { ...current, frequency: option } : current))}
                className={cn(
                  'border px-2.5 py-1 text-[10px] tracking-[0.1em] uppercase cursor-pointer',
                  draft.frequency === option
                    ? 'border-accent text-accent'
                    : 'border-line text-muted hover:text-ink',
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </section>

        {definition.selectGroups?.map((group) => (
          <section key={group.id}>
            <h3 className="mb-2 text-[10px] font-medium tracking-[0.16em] uppercase text-muted">
              {group.label}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {group.options.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() =>
                    setDraft((current) =>
                      current
                        ? { ...current, selects: { ...current.selects, [group.id]: option } }
                        : current,
                    )
                  }
                  className={cn(
                    'border px-2.5 py-1 text-[10px] tracking-[0.1em] uppercase cursor-pointer',
                    draft.selects[group.id] === option
                      ? 'border-accent text-accent'
                      : 'border-line text-muted hover:text-ink',
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </section>
        ))}

        {definition.chipGroups?.map((group) => (
          <section key={group.id}>
            <h3 className="mb-2 text-[10px] font-medium tracking-[0.16em] uppercase text-muted">
              {group.label}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {group.options.map((option) => {
                const active = (draft.chips[group.id] ?? []).includes(option)
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => toggleChip(group.id, option, group.multi)}
                    className={cn(
                      'border px-2.5 py-1 text-[10px] tracking-[0.08em] uppercase cursor-pointer',
                      active ? 'border-accent text-accent' : 'border-line text-muted hover:text-ink',
                    )}
                  >
                    {option}
                  </button>
                )
              })}
            </div>
          </section>
        ))}

        {definition.placeholders.map((field) => (
          <label key={field.id} className="block">
            <span className="mb-1.5 block text-[10px] tracking-[0.12em] uppercase text-muted">
              {field.label}
            </span>
            {field.multiline ? (
              <textarea
                value={draft.fields[field.id] ?? ''}
                onChange={(event) =>
                  setDraft((current) =>
                    current
                      ? {
                          ...current,
                          fields: { ...current.fields, [field.id]: event.target.value },
                        }
                      : current,
                  )
                }
                placeholder={field.hint}
                className="min-h-24 w-full resize-none border border-line bg-transparent px-3 py-2.5 text-[12px] text-ink outline-none placeholder:text-muted focus:border-accent"
              />
            ) : (
              <input
                value={draft.fields[field.id] ?? ''}
                onChange={(event) =>
                  setDraft((current) =>
                    current
                      ? {
                          ...current,
                          fields: { ...current.fields, [field.id]: event.target.value },
                        }
                      : current,
                  )
                }
                placeholder={field.hint}
                className="h-8 w-full border border-line bg-transparent px-3 text-[12px] outline-none placeholder:text-muted focus:border-accent"
              />
            )}
          </label>
        ))}
      </div>
    </Sheet>
  )
}
