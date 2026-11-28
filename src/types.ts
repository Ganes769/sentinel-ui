export const categories = ['Technology', 'AI Research', 'Business', 'Opportunities'] as const
export type Category = (typeof categories)[number]

export const severities = ['critical', 'warning', 'notable', 'info'] as const
export type Severity = (typeof severities)[number]

export type Discovery = {
  id: string
  title: string
  summary: string
  why: string
  action: string
  category: Category
  severity: Severity
  source: string
  sourceType: string
  timeLabel: string
  timestamp: string
  confidence: number
  checked: string[]
}

export type ActivityState = 'running' | 'done' | 'queued'

export type ActivityEvent = {
  id: string
  title: string
  detail: string
  time: string
  state: ActivityState
  category: Category
}

export type ReportStatus = 'Ready' | 'Draft' | 'Scheduled'

export type Report = {
  id: string
  title: string
  period: string
  status: ReportStatus
  highlights: number
  updated: string
  summary: string
  sections: { heading: string; body: string }[]
}

export type SourceStatus = 'healthy' | 'delayed' | 'paused'

export type Source = {
  id: string
  name: string
  kind: string
  status: SourceStatus
  cadence: string
  lastSync: string
  signals: number
  category: Category
}

export type MemoryStrength = 'core' | 'working' | 'fading'

export type MemoryItem = {
  id: string
  topic: string
  note: string
  strength: MemoryStrength
  updated: string
  references: number
}

export type NoticeTone = 'info' | 'warning' | 'critical'

export type Notice = {
  id: string
  title: string
  body: string
  time: string
  unread: boolean
  tone: NoticeTone
  discoveryId?: string
  href?: string
}

export type ChartPoint = {
  day: string
  Technology: number
  'AI Research': number
  Business: number
  Opportunities: number
}

export type Directive = {
  id: string
  text: string
  time: string
}
