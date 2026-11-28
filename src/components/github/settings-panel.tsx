import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { githubCategoryLabel, githubFrequencyLabel } from '@/lib/github'
import { cn } from '@/lib/utils'
import {
  GITHUB_CATEGORY_KEYS,
  GITHUB_FREQUENCIES,
  githubSettingsError,
  type GithubCategories,
  type GithubSettings,
  type GithubSettingsUpdate,
} from '@/services/api'

function fromServer(settings: GithubSettings): GithubSettingsUpdate {
  return {
    enabled: settings.enabled,
    frequency_minutes: settings.frequency_minutes,
    categories: Object.fromEntries(
      GITHUB_CATEGORY_KEYS.map((key) => [key, settings.categories[key] === true]),
    ) as GithubCategories,
  }
}

function sameSettings(a: GithubSettingsUpdate, b: GithubSettingsUpdate): boolean {
  return (
    a.enabled === b.enabled &&
    a.frequency_minutes === b.frequency_minutes &&
    GITHUB_CATEGORY_KEYS.every((key) => a.categories[key] === b.categories[key])
  )
}

export function GithubSettingsPanel({
  settings,
  saving,
  error,
  onSave,
}: {
  settings: GithubSettings
  saving: boolean
  /** Why the last save failed, if it did. */
  error: string | null
  /** Resolves true once the settings are saved and the page shows the saved values. */
  onSave: (next: GithubSettingsUpdate) => Promise<boolean>
}) {
  // Null means "show what the server has". Polling never overwrites an edit in progress.
  const [draft, setDraft] = useState<GithubSettingsUpdate | null>(null)
  const saved = fromServer(settings)
  const current = draft ?? saved
  const dirty = draft !== null && !sameSettings(draft, saved)
  const unsetCategories = GITHUB_CATEGORY_KEYS.filter((key) => typeof settings.categories[key] !== 'boolean')
  const problem = githubSettingsError(current)
  const canSave = (dirty || unsetCategories.length > 0) && !problem && !saving
  const enabledCategories = GITHUB_CATEGORY_KEYS.filter((key) => current.categories[key]).length

  function edit(patch: Partial<GithubSettingsUpdate>) {
    setDraft({ ...current, ...patch })
  }

  async function save() {
    if (!canSave) return
    if (await onSave(current)) setDraft(null)
  }

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[10px] tracking-[0.12em] uppercase text-muted">Settings</h2>
        {dirty && <p className="text-[10px] tracking-[0.08em] uppercase text-accent">Unsaved changes</p>}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[13px] font-medium">Monitoring</p>
          <p className="mt-0.5 text-[11px] text-muted">{current.enabled ? 'On' : 'Off'}</p>
        </div>
        <Switch
          checked={current.enabled}
          disabled={saving}
          onCheckedChange={(enabled) => edit({ enabled })}
          aria-label="GitHub monitoring"
        />
      </div>

      <div className="mt-4 border-t border-line pt-4">
        <p id="github-frequency-label" className="text-[10px] tracking-[0.12em] uppercase text-muted">
          Sync frequency
        </p>
        <div role="group" aria-labelledby="github-frequency-label" className="mt-2 flex flex-wrap gap-1.5">
          {GITHUB_FREQUENCIES.map((minutes) => {
            const active = current.frequency_minutes === minutes
            return (
              <button
                key={minutes}
                type="button"
                disabled={saving}
                aria-pressed={active}
                onClick={() => edit({ frequency_minutes: minutes })}
                className={cn(
                  'border px-2.5 py-1 text-[10px] tracking-[0.1em] uppercase cursor-pointer disabled:cursor-default disabled:opacity-40',
                  active ? 'border-accent text-accent' : 'border-line text-muted hover:text-ink',
                )}
              >
                {githubFrequencyLabel[minutes]}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-4 border-t border-line pt-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[10px] tracking-[0.12em] uppercase text-muted">Categories</p>
          <p className="text-[10px] tracking-[0.08em] uppercase text-muted">
            {enabledCategories} of {GITHUB_CATEGORY_KEYS.length} on
          </p>
        </div>
        <ul className="mt-2 divide-y divide-line">
          {GITHUB_CATEGORY_KEYS.map((key) => (
            <li key={key} className="flex items-center justify-between gap-3 py-2">
              <span className="text-[12px]">{githubCategoryLabel[key]}</span>
              <Switch
                checked={current.categories[key]}
                disabled={saving}
                onCheckedChange={(checked) =>
                  edit({ categories: { ...current.categories, [key]: checked } })
                }
                aria-label={githubCategoryLabel[key]}
              />
            </li>
          ))}
        </ul>
      </div>

      {problem && (
        <p role="alert" className="mt-3 text-[12px] leading-5 text-accent">
          {problem}
        </p>
      )}
      {!problem && error && (
        <p role="alert" className="mt-3 text-[12px] leading-5 text-accent">
          {error}
        </p>
      )}
      {!problem && unsetCategories.length > 0 && (
        <p className="mt-3 text-[12px] leading-5 text-muted">
          The API has no value for {unsetCategories.map((key) => githubCategoryLabel[key]).join(', ')}, so{' '}
          {unsetCategories.length === 1 ? 'it is' : 'they are'} shown as off. Saving sends all seven.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
        <Button size="sm" disabled={!canSave} onClick={() => void save()}>
          {saving ? 'Saving…' : 'Save settings'}
        </Button>
        {dirty && (
          <Button size="sm" variant="ghost" disabled={saving} onClick={() => setDraft(null)}>
            Discard
          </Button>
        )}
      </div>
    </Card>
  )
}
