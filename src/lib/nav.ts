import {
  Activity,
  Brain,
  FileText,
  LayoutDashboard,
  MessageSquareText,
  Plug,
  Radio,
  Rss,
  Settings,
  Shield,
  type LucideIcon,
} from 'lucide-react'

export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

export const primaryNav: NavItem[] = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/feed', label: 'Intelligence Feed', icon: Rss },
  { to: '/ask', label: 'Ask Sentinel', icon: MessageSquareText },
  { to: '/activity', label: 'Live Activity', icon: Activity },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/sources', label: 'Sources', icon: Radio },
  { to: '/integrations', label: 'Personal Integrations', icon: Plug },
  { to: '/memory', label: 'Memory', icon: Brain },
]

export const secondaryNav: NavItem[] = [
  { to: '/connections', label: 'Connections & Privacy', icon: Shield },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export const crumbLabels: Record<string, string> = {
  '/': 'Overview',
  '/feed': 'Intelligence Feed',
  '/ask': 'Ask Sentinel',
  '/activity': 'Live Activity',
  '/reports': 'Reports',
  '/sources': 'Sources',
  '/integrations': 'Personal Integrations',
  '/integrations/github': 'GitHub Monitoring',
  '/integrations/gmail': 'Gmail',
  '/memory': 'Memory',
  '/connections': 'Connections & Privacy',
  '/settings': 'Settings',
}
