import {
  BriefcaseBusiness,
  CalendarDays,
  CloudSun,
  GitBranch,
  Landmark,
  Mail,
  type LucideIcon,
} from 'lucide-react'

export type IntegrationId =
  | 'github'
  | 'calendar'
  | 'gmail'
  | 'jobs'
  | 'fintech'
  | 'weather'

export type ConnectionKind = 'oauth' | 'configure'

export type IntegrationStatus =
  | 'not_connected'
  | 'not_configured'
  | 'monitoring'
  | 'paused'

export type IntegrationToggle = {
  id: string
  label: string
  defaultOn: boolean
}

export type IntegrationStat = {
  id: string
  label: string
  value: string
}

export type IntegrationDefinition = {
  id: IntegrationId
  name: string
  category: string
  description: string
  icon: LucideIcon
  connectionKind: ConnectionKind
  initialStatus: Exclude<IntegrationStatus, 'monitoring' | 'paused'>
  stats: IntegrationStat[]
  toggles: IntegrationToggle[]
  frequencies: string[]
  defaultFrequency: string
  placeholders: { id: string; label: string; hint: string; multiline?: boolean }[]
  chipGroups?: {
    id: string
    label: string
    options: string[]
    multi?: boolean
  }[]
  selectGroups?: {
    id: string
    label: string
    options: string[]
    defaultValue: string
  }[]
  privacyNote?: string
  readOnlyNote?: string
}

export const integrationsCatalog: IntegrationDefinition[] = [
  {
    id: 'github',
    name: 'GitHub',
    category: 'Developer Activity',
    description:
      'Monitor my repositories, issues, releases, pull requests, commits, CI failures, and security advisories.',
    icon: GitBranch,
    connectionKind: 'oauth',
    initialStatus: 'not_connected',
    stats: [
      { id: 'repos', label: 'Repositories monitored', value: '0' },
      { id: 'releases', label: 'New releases', value: '0' },
      { id: 'issues', label: 'Open issues', value: '0' },
      { id: 'ci', label: 'Failed CI workflows', value: '0' },
    ],
    toggles: [
      { id: 'repositories', label: 'Repositories', defaultOn: true },
      { id: 'releases', label: 'Releases', defaultOn: true },
      { id: 'commits', label: 'Commits', defaultOn: false },
      { id: 'issues', label: 'Issues', defaultOn: true },
      { id: 'pull_requests', label: 'Pull requests', defaultOn: true },
      { id: 'ci', label: 'CI/CD failures', defaultOn: true },
      { id: 'security', label: 'Security advisories', defaultOn: true },
    ],
    frequencies: ['Every 15 min', 'Every hour', 'Every 6 hours', 'Daily'],
    defaultFrequency: 'Every hour',
    placeholders: [
      {
        id: 'repos',
        label: 'Repositories',
        hint: 'Select repositories to monitor. Coming in a later phase.',
      },
    ],
  },
  {
    id: 'calendar',
    name: 'Google Calendar',
    category: 'Personal Schedule',
    description:
      'Monitor upcoming events, deadlines, interviews, appointments, and reminders.',
    icon: CalendarDays,
    connectionKind: 'oauth',
    initialStatus: 'not_connected',
    stats: [
      { id: 'upcoming', label: 'Upcoming events', value: '0' },
      { id: 'today', label: 'Events today', value: '0' },
      { id: 'deadlines', label: 'Upcoming deadlines', value: '0' },
    ],
    toggles: [
      { id: 'events', label: 'Upcoming events', defaultOn: true },
      { id: 'interviews', label: 'Interviews', defaultOn: true },
      { id: 'deadlines', label: 'Deadlines', defaultOn: true },
      { id: 'reminders', label: 'Reminders', defaultOn: false },
      { id: 'briefing', label: 'Daily briefing', defaultOn: true },
    ],
    frequencies: ['Every 15 min', 'Every hour', 'Morning brief only'],
    defaultFrequency: 'Every hour',
    placeholders: [
      {
        id: 'calendars',
        label: 'Calendars',
        hint: 'Choose which calendars Sentinel can read. Coming soon.',
      },
    ],
    selectGroups: [
      {
        id: 'alert_timing',
        label: 'Alert timing',
        options: ['15 minutes before', '30 minutes before', '1 hour before', '1 day before'],
        defaultValue: '1 hour before',
      },
    ],
  },
  {
    id: 'gmail',
    name: 'Gmail',
    category: 'Important Communications',
    description:
      'Identify important emails, job application replies, interview invitations, deadlines, travel information, and messages requiring follow-up.',
    icon: Mail,
    connectionKind: 'oauth',
    initialStatus: 'not_connected',
    stats: [
      { id: 'monitored', label: 'Emails monitored', value: '0' },
      { id: 'important', label: 'Important emails', value: '0' },
      { id: 'followups', label: 'Follow-ups required', value: '0' },
    ],
    toggles: [
      { id: 'jobs', label: 'Job application emails', defaultOn: true },
      { id: 'interviews', label: 'Interview invitations', defaultOn: true },
      { id: 'deadlines', label: 'Important deadlines', defaultOn: true },
      { id: 'travel', label: 'Travel emails', defaultOn: false },
      { id: 'bills', label: 'Bills and financial emails', defaultOn: false },
      { id: 'replies', label: 'Emails requiring replies', defaultOn: true },
    ],
    frequencies: ['Every 15 min', 'Every hour', 'Every 3 hours'],
    defaultFrequency: 'Every hour',
    placeholders: [
      {
        id: 'filters',
        label: 'Email filtering',
        hint: 'Add senders, labels, or keywords to include. Coming soon.',
        multiline: true,
      },
    ],
    readOnlyNote:
      'Sentinel requests permission to read your mail and to compose drafts and send messages when you ask it to. It cannot delete mail. Disconnecting revokes access at Google.',
    privacyNote:
      'Sentinel will only analyze emails according to the selected monitoring categories.',
  },
  {
    id: 'jobs',
    name: 'Jobs & Career',
    category: 'Opportunity Monitoring',
    description:
      'Discover relevant graduate and junior software engineering jobs, AI jobs, backend/frontend positions, internships, remote roles, and sponsorship opportunities.',
    icon: BriefcaseBusiness,
    connectionKind: 'configure',
    initialStatus: 'not_configured',
    stats: [
      { id: 'discovered', label: 'Jobs discovered', value: '0' },
      { id: 'matching', label: 'Matching jobs', value: '0' },
      { id: 'new', label: 'New opportunities', value: '0' },
    ],
    toggles: [
      { id: 'graduate', label: 'Graduate roles', defaultOn: true },
      { id: 'junior', label: 'Junior roles', defaultOn: true },
      { id: 'internships', label: 'Internships', defaultOn: true },
      { id: 'sponsorship', label: 'Visa sponsorship', defaultOn: true },
    ],
    frequencies: ['Every 6 hours', 'Daily', 'Twice weekly'],
    defaultFrequency: 'Daily',
    placeholders: [
      {
        id: 'titles',
        label: 'Job titles',
        hint: 'Graduate Software Engineer, Junior Software Engineer, Backend Developer…',
        multiline: true,
      },
      {
        id: 'skills',
        label: 'Skills',
        hint: 'Python, TypeScript, React, FastAPI…',
      },
      {
        id: 'location',
        label: 'Location',
        hint: 'City, country, or region',
      },
      {
        id: 'salary',
        label: 'Salary range',
        hint: 'Optional preferred range',
      },
      {
        id: 'sources',
        label: 'Job sources',
        hint: 'Select boards and company careers pages. Coming soon.',
      },
    ],
    chipGroups: [
      {
        id: 'work_mode',
        label: 'Work mode',
        options: ['Remote', 'Hybrid', 'On-site'],
        multi: true,
      },
      {
        id: 'experience',
        label: 'Experience level',
        options: ['Internship', 'Graduate', 'Junior', 'Mid'],
        multi: true,
      },
      {
        id: 'preferred_titles',
        label: 'Example preferred titles',
        options: [
          'Graduate Software Engineer',
          'Junior Software Engineer',
          'Backend Developer',
          'Frontend Developer',
          'AI Engineer',
          'Python Developer',
        ],
        multi: true,
      },
    ],
  },
  {
    id: 'fintech',
    name: 'Fintech',
    category: 'Financial Intelligence',
    description:
      'Monitor fintech startups, funding, acquisitions, digital banking, payments, financial technology products, regulations, and market developments.',
    icon: Landmark,
    connectionKind: 'configure',
    initialStatus: 'not_configured',
    stats: [
      { id: 'articles', label: 'Articles monitored', value: '0' },
      { id: 'important', label: 'Important developments', value: '0' },
      { id: 'funding', label: 'Funding announcements', value: '0' },
    ],
    toggles: [
      { id: 'startups', label: 'Fintech startups', defaultOn: true },
      { id: 'funding', label: 'Funding rounds', defaultOn: true },
      { id: 'acquisitions', label: 'Acquisitions', defaultOn: true },
      { id: 'payments', label: 'Payments', defaultOn: true },
      { id: 'digital_banking', label: 'Digital banking', defaultOn: false },
      { id: 'open_banking', label: 'Open banking', defaultOn: false },
      { id: 'regulations', label: 'Financial regulations', defaultOn: true },
      { id: 'products', label: 'New fintech products', defaultOn: true },
    ],
    frequencies: ['Every hour', 'Every 6 hours', 'Daily'],
    defaultFrequency: 'Every 6 hours',
    placeholders: [
      {
        id: 'watchlist',
        label: 'Company watchlist',
        hint: 'Add companies to watch. Coming soon.',
        multiline: true,
      },
      {
        id: 'keywords',
        label: 'Keywords',
        hint: 'payments, open banking, Series A…',
      },
      {
        id: 'sources',
        label: 'Sources',
        hint: 'Select fintech news sources. Coming soon.',
      },
    ],
  },
  {
    id: 'weather',
    name: 'Weather',
    category: 'Daily Awareness',
    description:
      'Monitor weather conditions and alerts that could affect my daily plans, travel, and commute.',
    icon: CloudSun,
    connectionKind: 'configure',
    initialStatus: 'not_configured',
    stats: [
      { id: 'conditions', label: 'Current conditions', value: '—' },
      { id: 'alerts', label: 'Forecast alerts', value: '0' },
    ],
    toggles: [
      { id: 'rain', label: 'Heavy rain', defaultOn: true },
      { id: 'storms', label: 'Storms', defaultOn: true },
      { id: 'snow', label: 'Snow', defaultOn: true },
      { id: 'freezing', label: 'Freezing conditions', defaultOn: true },
      { id: 'winds', label: 'Strong winds', defaultOn: false },
      { id: 'commute', label: 'Weather affecting commute', defaultOn: true },
    ],
    frequencies: ['Every hour', 'Morning and evening', 'Daily'],
    defaultFrequency: 'Every hour',
    placeholders: [
      {
        id: 'location',
        label: 'Location',
        hint: 'City or postcode for forecasts. Coming soon.',
      },
    ],
    selectGroups: [
      {
        id: 'severity',
        label: 'Alert severity',
        options: ['Advisory', 'Watch', 'Warning'],
        defaultValue: 'Watch',
      },
      {
        id: 'period',
        label: 'Forecast period',
        options: ['Today', 'Next 3 days', 'Next 7 days'],
        defaultValue: 'Next 3 days',
      },
    ],
  },
]

export function statusLabel(status: IntegrationStatus) {
  switch (status) {
    case 'not_connected':
      return 'Not Connected'
    case 'not_configured':
      return 'Not Configured'
    case 'monitoring':
      return 'Monitoring'
    case 'paused':
      return 'Monitoring Paused'
  }
}

export function statusBadgeClass(status: IntegrationStatus) {
  switch (status) {
    case 'monitoring':
      return 'border-accent/40 text-accent'
    case 'paused':
      return 'border-line text-ink'
    case 'not_connected':
    case 'not_configured':
      return 'border-line text-muted'
  }
}

export function createInitialIntegrationState() {
  return Object.fromEntries(
    integrationsCatalog.map((item) => [
      item.id,
      {
        enabled: false,
        status: item.initialStatus as IntegrationStatus,
        frequency: item.defaultFrequency,
        toggles: Object.fromEntries(item.toggles.map((toggle) => [toggle.id, toggle.defaultOn])),
        fields: Object.fromEntries(item.placeholders.map((field) => [field.id, ''])),
        selects: Object.fromEntries(
          (item.selectGroups ?? []).map((group) => [group.id, group.defaultValue]),
        ),
        chips: Object.fromEntries(
          (item.chipGroups ?? []).map((group) => [
            group.id,
            group.id === 'preferred_titles'
              ? ['Graduate Software Engineer', 'Junior Software Engineer', 'AI Engineer']
              : group.id === 'work_mode'
                ? ['Remote', 'Hybrid']
                : group.id === 'experience'
                  ? ['Graduate', 'Junior']
                  : ([] as string[]),
          ]),
        ),
      },
    ]),
  ) as Record<IntegrationId, IntegrationRuntimeState>
}

export type IntegrationRuntimeState = {
  enabled: boolean
  status: IntegrationStatus
  frequency: string
  toggles: Record<string, boolean>
  fields: Record<string, string>
  selects: Record<string, string>
  chips: Record<string, string[]>
}
