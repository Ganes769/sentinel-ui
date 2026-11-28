import { motion } from 'framer-motion'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { useApp } from '@/context/app-context'
import { cn } from '@/lib/utils'

const sensitivities = ['Focused', 'Balanced', 'Everything'] as const

export function SettingsPage() {
  const { notify } = useApp()
  const [name, setName] = useState('Ganesh')
  const [briefing, setBriefing] = useState('07:30')
  const [quietStart, setQuietStart] = useState('22:00')
  const [quietEnd, setQuietEnd] = useState('07:00')
  const [sensitivity, setSensitivity] = useState<(typeof sensitivities)[number]>('Balanced')
  const [digest, setDigest] = useState(true)

  return (
    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
      <header className="mb-5">
        <h1 className="text-[clamp(24px,3vw,32px)] font-semibold tracking-[-0.03em]">Settings</h1>
        <p className="mt-1.5 max-w-xl text-[13px] leading-6 text-muted">
          How Sentinel addresses you and when it is allowed to interrupt.
        </p>
      </header>

      <Card className="max-w-2xl p-5">
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault()
            notify('Settings saved on this device')
          }}
        >
          <label className="block">
            <span className="mb-1.5 block text-[10px] tracking-[0.12em] uppercase text-muted">Display name</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="h-8 w-full border border-line bg-transparent px-3 text-[12px] outline-none focus:border-accent"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Morning brief" value={briefing} onChange={setBriefing} />
            <Field label="Quiet hours from" value={quietStart} onChange={setQuietStart} />
            <Field label="Quiet hours until" value={quietEnd} onChange={setQuietEnd} />
          </div>

          <fieldset>
            <legend className="mb-2 text-[10px] tracking-[0.12em] uppercase text-muted">Alert sensitivity</legend>
            <div className="flex flex-wrap gap-1.5">
              {sensitivities.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSensitivity(option)}
                  className={cn(
                    'border px-3 py-1 text-[10px] tracking-[0.1em] uppercase cursor-pointer',
                    sensitivity === option
                      ? 'border-accent text-accent'
                      : 'border-line text-muted hover:text-ink',
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="flex items-center justify-between gap-4 border border-line px-3 py-3">
            <div>
              <p className="text-[12px] font-medium">Email digest</p>
              <p className="text-[11px] text-muted">Send the morning brief to your inbox.</p>
            </div>
            <Switch checked={digest} onCheckedChange={setDigest} aria-label="Email digest" />
          </div>

          <div className="flex items-center justify-between gap-4">
            <p className="text-[10px] tracking-[0.1em] uppercase text-muted">Workspace appearance is decode.</p>
            <Button type="submit">Save settings</Button>
          </div>
        </form>
      </Card>
    </motion.div>
  )
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] tracking-[0.12em] uppercase text-muted">{label}</span>
      <input
        type="time"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 w-full border border-line bg-transparent px-3 text-[12px] outline-none focus:border-accent"
      />
    </label>
  )
}
