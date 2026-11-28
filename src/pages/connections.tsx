import { motion } from 'framer-motion'
import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'

const initialConnections = [
  { id: 'github', name: 'GitHub', detail: 'Status, changelog, and your workflow usage', connected: true },
  { id: 'calendar', name: 'Calendar', detail: 'Used to time the morning brief around your day', connected: true },
  { id: 'rss', name: 'RSS and docs', detail: '12 public feeds, including arXiv and company blogs', connected: true },
  { id: 'mail', name: 'Email forwarding', detail: 'Newsletters you choose to forward in', connected: false },
  { id: 'slack', name: 'Slack', detail: 'Optional delivery channel for critical alerts', connected: false },
]

const initialPrivacy = [
  { id: 'excerpts', label: 'Keep short source excerpts', detail: 'Stored so a discovery can show what was read.', on: true },
  { id: 'memory', label: 'Use memory while ranking', detail: 'Personal context changes what is promoted.', on: true },
  { id: 'public', label: 'Read the public web in the background', detail: 'Only sources you have enabled.', on: true },
  { id: 'share', label: 'Share this workspace', detail: 'Off. This workspace stays personal.', on: false },
]

export function ConnectionsPage() {
  const [connections, setConnections] = useState(initialConnections)
  const [privacy, setPrivacy] = useState(initialPrivacy)

  return (
    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
      <header className="mb-5">
        <h1 className="text-[clamp(24px,3vw,32px)] font-semibold tracking-[-0.03em]">Connections & Privacy</h1>
        <p className="mt-1.5 max-w-xl text-[13px] leading-6 text-muted">
          What Sentinel can read, and what stays in this personal workspace.
        </p>
      </header>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card className="p-2">
          <h2 className="px-3 pt-2 pb-1 text-[10px] font-medium tracking-[0.14em] uppercase text-muted">
            Connections
          </h2>
          <ul>
            {connections.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-medium">{item.name}</p>
                  <p className="text-[11px] text-muted">{item.detail}</p>
                </div>
                <Switch
                  checked={item.connected}
                  aria-label={`${item.connected ? 'Disconnect' : 'Connect'} ${item.name}`}
                  onCheckedChange={(checked) =>
                    setConnections((current) =>
                      current.map((connection) =>
                        connection.id === item.id ? { ...connection, connected: checked } : connection,
                      ),
                    )
                  }
                />
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-2">
          <h2 className="px-3 pt-2 pb-1 text-[10px] font-medium tracking-[0.14em] uppercase text-muted">Privacy</h2>
          <ul>
            {privacy.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-medium">{item.label}</p>
                  <p className="text-[11px] text-muted">{item.detail}</p>
                </div>
                <Switch
                  checked={item.on}
                  aria-label={item.label}
                  onCheckedChange={(checked) =>
                    setPrivacy((current) =>
                      current.map((rule) => (rule.id === item.id ? { ...rule, on: checked } : rule)),
                    )
                  }
                />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </motion.div>
  )
}
