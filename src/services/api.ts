import axios from 'axios'

const LOOPBACK_HOSTS = ['localhost', '127.0.0.1']

/**
 * Browsers treat localhost and 127.0.0.1 as different sites and would not send
 * the sign-in cookie between them, so call a local API by the page's own name.
 */
function apiBaseUrl(configured: string): string {
  const url = new URL(configured)
  const page = window.location.hostname
  if (LOOPBACK_HOSTS.includes(url.hostname) && LOOPBACK_HOSTS.includes(page)) url.hostname = page
  return url.href.replace(/\/$/, '')
}

export const API_BASE_URL = apiBaseUrl(import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000')

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  // Sends the HttpOnly sign-in cookie.
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Cache-Control': 'no-cache',
    Pragma: 'no-cache',
  },
})

api.interceptors.request.use((config) => {
  // Bust GET caches so Celery rows show up on poll without a hard refresh.
  config.params = {
    ...config.params,
    _ts: Date.now(),
  }
  return config
})

export type Theme = {
  id: number
  name: string
  description: string
}

export type ThemesResponse = {
  count: number
  themes: Theme[]
}

export type Importance = 'low' | 'medium' | 'high'

export type LiveDiscovery = {
  id: number
  document_external_id: string
  source_name: string
  title: string
  summary: string
  what_happened: string
  why_it_matters: string
  importance: Importance
  relevance_score: number
  theme_ids: number[]
  /** News items carry a topic, GitHub items a severity or event type. Some rows have none. */
  category: string | null
  url: string
  published_at: string
  discovered_at: string
}

export type DiscoveriesResponse = {
  count: number
  discoveries: LiveDiscovery[]
}

export type AgentRunStatus = 'ok' | 'failed' | 'running'

export type AgentRun = {
  id: number
  started_at: string
  finished_at: string | null
  status: AgentRunStatus
  fetched: number
  new_items: number
  saved: number
  error: string | null
}

export type AgentStatusResponse = {
  agent_status: string
  last_run: AgentRun | null
}

export type ActivityEventStatus = 'ok' | 'failed' | 'running' | 'queued' | string

export type ActivityEventMeta = {
  discovery_id?: number
  importance?: Importance
  relevance_score?: number
  url?: string
  source_name?: string
  [key: string]: unknown
}

export type ActivityEvent = {
  id: string
  type: string
  status: ActivityEventStatus
  message: string
  timestamp: string
  run_id: number | null
  meta: ActivityEventMeta | null
}

export type ActivityResponse = {
  count: number
  events: ActivityEvent[]
}

export function apiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return `Cannot reach the API at ${API_BASE_URL}.`
    return `The API returned ${error.response.status}.`
  }
  return 'Could not load Sentinel data.'
}

export async function getThemes(): Promise<ThemesResponse> {
  const response = await api.get<ThemesResponse>('/api/v1/themes/')
  return response.data
}

export async function getDiscoveries(limit = 20): Promise<DiscoveriesResponse> {
  const response = await api.get<DiscoveriesResponse>('/api/v1/discoveries/', {
    params: { limit },
  })
  return response.data
}

export async function getAgentStatus(): Promise<AgentStatusResponse> {
  const response = await api.get<AgentStatusResponse>('/api/v1/agent/status')
  return response.data
}

export async function getActivity(limit = 50): Promise<ActivityResponse> {
  const response = await api.get<ActivityResponse>('/api/v1/activity/', {
    params: { limit },
  })
  return response.data
}

export async function ingestArxiv(maxResults = 10): Promise<unknown> {
  const response = await api.get('/api/v1/ingestion/arxiv', {
    params: { max_results: maxResults },
    timeout: 120000,
  })
  return response.data
}

export async function ingestOpenai(maxResults = 10): Promise<unknown> {
  const response = await api.get('/api/v1/ingestion/openai', {
    params: { max_results: maxResults },
    timeout: 120000,
  })
  return response.data
}

// ---------------------------------------------------------------------------
// GitHub monitoring. Four routes are used: the overview, sync, analyze, and
// settings. The overview already carries stats, settings, repositories, and
// events, so the page never calls /stats, /repositories, or /events.
// ---------------------------------------------------------------------------

export const GITHUB_FREQUENCIES = [15, 60, 360, 1440] as const
export type GithubFrequency = (typeof GITHUB_FREQUENCIES)[number]

export const GITHUB_CATEGORY_KEYS = [
  'repositories',
  'releases',
  'commits',
  'issues',
  'pull_requests',
  'ci_failures',
  'security_advisories',
] as const
export type GithubCategoryKey = (typeof GITHUB_CATEGORY_KEYS)[number]
export type GithubCategories = Record<GithubCategoryKey, boolean>

export const GITHUB_EVENT_CATEGORIES = [
  'ci_failure',
  'release',
  'issue',
  'pull_request',
  'security_advisory',
  'commit',
] as const
export type GithubEventCategory = (typeof GITHUB_EVENT_CATEGORIES)[number]

export const GITHUB_EVENTS_LIMIT = { min: 1, max: 200, default: 50 } as const

export type GithubStats = {
  repositories_monitored: number
  new_releases: number
  open_issues: number
  failed_ci_workflows: number
}

export type GithubSettings = {
  id: number
  enabled: boolean
  frequency_minutes: number
  categories: Partial<Record<string, boolean>>
  last_sync_at: string | null
  updated_at: string | null
}

export type GithubSettingsUpdate = {
  enabled: boolean
  frequency_minutes: number
  categories: GithubCategories
}

export type GithubRepository = {
  id: number
  github_id: number
  full_name: string
  name: string
  description: string | null
  html_url: string
  language: string | null
  stars: number
  forks: number
  is_private: boolean
  is_monitored: boolean
  github_updated_at: string | null
  created_at: string
}

export type GithubEvent = {
  id: number
  event_type: string
  repo_full_name: string
  external_id: string
  title: string
  body: string | null
  url: string | null
  status: string | null
  created_at_github: string | null
  created_at: string
}

export type GithubOverview = {
  stats: GithubStats
  settings: GithubSettings
  repositories: GithubRepository[]
  repositories_count: number
  events: GithubEvent[]
  events_count: number
}

export type GithubSyncWarning = {
  repository?: string
  category?: string
  error?: string
}

export type GithubSyncResult = {
  status?: string
  repositories_checked?: number
  events_fetched?: number
  new_events_saved?: number
  warnings?: GithubSyncWarning[]
}

export type GithubAnalyzeResult = {
  status?: string
  sync?: GithubSyncResult | null
  events_analyzed?: number
  discoveries_saved?: number
  errors?: unknown[]
}

export function isGithubFrequency(value: number): value is GithubFrequency {
  return (GITHUB_FREQUENCIES as readonly number[]).includes(value)
}

export function clampGithubEventsLimit(value: number): number {
  if (!Number.isFinite(value)) return GITHUB_EVENTS_LIMIT.default
  return Math.min(GITHUB_EVENTS_LIMIT.max, Math.max(GITHUB_EVENTS_LIMIT.min, Math.round(value)))
}

/** Returns a message when the settings body would be rejected, otherwise null. */
export function githubSettingsError(input: {
  enabled: unknown
  frequency_minutes: unknown
  categories: Partial<Record<string, unknown>> | null | undefined
}): string | null {
  if (typeof input.enabled !== 'boolean') return 'Monitoring must be on or off.'
  if (typeof input.frequency_minutes !== 'number' || !isGithubFrequency(input.frequency_minutes)) {
    return 'Choose a sync frequency: 15 minutes, 1 hour, 6 hours, or 24 hours.'
  }
  const missing = GITHUB_CATEGORY_KEYS.filter((key) => typeof input.categories?.[key] !== 'boolean')
  if (missing.length > 0) return `Every category needs an on or off value. Missing: ${missing.join(', ')}.`
  return null
}

/** Error text for GitHub actions, including the reason FastAPI gives when it has one. */
export function githubErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED') return 'The request timed out.'
    const detail: unknown = error.response?.data?.detail
    if (typeof detail === 'string' && detail) return `${apiErrorMessage(error)} ${detail}`
    if (Array.isArray(detail) && typeof detail[0]?.msg === 'string') {
      return `${apiErrorMessage(error)} ${detail[0].msg}`
    }
    return apiErrorMessage(error)
  }
  if (error instanceof Error && error.message) return error.message
  return 'The GitHub request failed.'
}

export async function getGithubOverview(
  options: { eventsLimit?: number; category?: string | null } = {},
): Promise<GithubOverview> {
  const params: { events_limit: number; category?: string } = {
    events_limit: clampGithubEventsLimit(options.eventsLimit ?? GITHUB_EVENTS_LIMIT.default),
  }
  if (options.category) params.category = options.category
  const response = await api.get<GithubOverview>('/api/v1/github', { params })
  return response.data
}

/** A sync walks every repository on GitHub, so it can take most of a minute. */
export async function syncGithub(): Promise<GithubSyncResult> {
  const response = await api.post<GithubSyncResult>('/api/v1/github/sync', undefined, {
    timeout: 180000,
  })
  return response.data
}

let githubAnalysisInFlight: Promise<GithubAnalyzeResult> | null = null

/** The analysis that is running right now, if any. Survives leaving and reopening the page. */
export function currentGithubAnalysis(): Promise<GithubAnalyzeResult> | null {
  return githubAnalysisInFlight
}

/**
 * Sync, then have Ollama analyze the new events and save discoveries. Ollama is
 * slow, so the timeout is long, and a second call while one is running joins it
 * instead of starting another run.
 */
export function analyzeGithub(): Promise<GithubAnalyzeResult> {
  if (githubAnalysisInFlight) return githubAnalysisInFlight
  const request = api
    .post<GithubAnalyzeResult>('/api/v1/github/analyze', undefined, { timeout: 600000 })
    .then((response) => response.data)
    .finally(() => {
      githubAnalysisInFlight = null
    })
  githubAnalysisInFlight = request
  return request
}

export async function updateGithubSettings(settings: GithubSettingsUpdate): Promise<unknown> {
  const problem = githubSettingsError(settings)
  if (problem) throw new Error(problem)
  // Rebuild the body so exactly the seven category keys are sent.
  const categories = Object.fromEntries(
    GITHUB_CATEGORY_KEYS.map((key) => [key, settings.categories[key]]),
  ) as GithubCategories
  const response = await api.put('/api/v1/github/settings', {
    enabled: settings.enabled,
    frequency_minutes: settings.frequency_minutes,
    categories,
  })
  return response.data
}

// ---------------------------------------------------------------------------
// Ask Sentinel (retrieval-augmented chat) and semantic memory.
// Keep the trailing slashes as written: POSTing without them gets a 307.
// ---------------------------------------------------------------------------

export type ChatHistoryTurn = {
  role: 'user' | 'assistant'
  content: string
}

export type ChatRequest = {
  question: string
  /** Previous turns, oldest first. */
  history?: ChatHistoryTurn[]
  /** Sources to retrieve, 1-20. The server defaults to 8. */
  k?: number
  kind?: string | null
  /** Only search the last N days. */
  since_days?: number | null
}

export type ChatSource = {
  /** The number the answer cites, as in [1]. */
  n: number
  title: string
  source: string
  url: string | null
  similarity: number
  ref_id: string
}

export type ChatResponse = {
  /** Markdown with inline citations such as [1] or [2][3]. */
  answer: string
  /** Only the sources the answer actually cites; empty for general chat. */
  sources: ChatSource[]
  /** "memory" when the answer cites monitored sources, "general" otherwise. */
  mode?: 'memory' | 'general'
}

export type MemoryMetadata = {
  url?: string
  category?: string
  importance?: Importance
  published_at?: string
  [key: string]: unknown
}

export type MemoryItem = {
  id: number
  kind: string
  ref_id: string
  source_name: string
  title: string
  content: string
  metadata: MemoryMetadata
  created_at: string
}

export type MemorySearchResult = MemoryItem & {
  similarity: number
}

export type MemorySearchRequest = {
  query: string
  /** 1-50, server default 5. */
  k?: number
  kind?: string
  source?: string
  since_days?: number
  /** 0-1. */
  min_similarity?: number
}

export type MemorySearchResponse = {
  count: number
  results: MemorySearchResult[]
}

export type MemoryListResponse = {
  count: number
  memories: MemoryItem[]
}

/** Prefers the backend's { detail } text (e.g. a 503 when the LLM or embedder is down). */
export function apiDetailMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED') return 'The request timed out.'
    const detail: unknown = error.response?.data?.detail
    if (typeof detail === 'string' && detail) return detail
    if (Array.isArray(detail) && typeof detail[0]?.msg === 'string') return detail[0].msg
  }
  return apiErrorMessage(error)
}

/** Answers come from a local LLM and take 3-15 seconds, so allow a generous timeout. */
export async function sendChat(
  request: ChatRequest,
  options: { signal?: AbortSignal } = {},
): Promise<ChatResponse> {
  const response = await api.post<ChatResponse>('/api/v1/chat/', request, {
    timeout: 120000,
    signal: options.signal,
  })
  return response.data
}

export async function searchMemory(
  request: MemorySearchRequest,
  options: { signal?: AbortSignal } = {},
): Promise<MemorySearchResponse> {
  const response = await api.post<MemorySearchResponse>('/api/v1/memory/search', request, {
    timeout: 30000,
    signal: options.signal,
  })
  return response.data
}

export async function listMemories(
  options: { kind?: string; limit?: number; signal?: AbortSignal } = {},
): Promise<MemoryListResponse> {
  const params: { limit: number; kind?: string } = { limit: options.limit ?? 50 }
  if (options.kind) params.kind = options.kind
  const response = await api.get<MemoryListResponse>('/api/v1/memory/', {
    params,
    signal: options.signal,
  })
  return response.data
}

// ---------------------------------------------------------------------------
// Account integrations. Status comes from GET /api/v1/integrations; tokens
// never reach the browser. Gmail connects through a full-page redirect to
// Google, so the connect route is a URL to navigate to, not an XHR call.
// ---------------------------------------------------------------------------

export type IntegrationProviderId = 'gmail' | 'github' | 'google_calendar' | 'google_drive'

export type IntegrationConnectionStatus = 'connected' | 'reconnect_required' | 'disconnected'

export type IntegrationConnection = {
  provider: IntegrationProviderId
  status: IntegrationConnectionStatus
  connected: boolean
  account_email: string | null
  scopes: string[]
  updated_at: string | null
  /** False when the server is missing the OAuth settings for this provider. */
  connectable?: boolean
}

export type IntegrationsResponse = {
  integrations: IntegrationConnection[]
}

export async function getIntegrations(): Promise<IntegrationsResponse> {
  const response = await api.get<IntegrationsResponse>('/api/v1/integrations')
  return response.data
}

/** Navigate the whole page here; the backend redirects on to Google's consent screen. */
export function gmailConnectUrl(): string {
  return `${API_BASE_URL}/api/gmail/connect`
}

/** Revokes Google access and deletes stored credentials. Safe to repeat. */
export async function disconnectGmail(): Promise<IntegrationConnection> {
  const response = await api.delete<IntegrationConnection>('/api/gmail/disconnect')
  return response.data
}

/** Messages for the ?reason= the OAuth callback adds when it redirects back. */
export const gmailConnectErrorMessage: Record<string, string> = {
  access_denied: 'Gmail was not connected because access was declined.',
  insufficient_scope: 'Gmail needs both read and compose permissions. Connect again and allow both.',
  expired_state: 'The Gmail sign-in took too long. Please try again.',
  invalid_state: 'That Gmail sign-in link was not valid for this browser. Please start again.',
  token_exchange_failed: 'Google did not complete the sign-in. Please try again.',
  authorization_failed: 'Google could not authorize Gmail. Please try again.',
  server_error: 'Sentinel could not save the Gmail connection. Please try again.',
}

// ---------------------------------------------------------------------------
// Sign-in. One owner, one password; the session is an HttpOnly cookie that
// JavaScript cannot read.
// ---------------------------------------------------------------------------

export type Session = {
  authenticated: boolean
  /** False until scripts/set_password.py has been run on the server. */
  password_set: boolean
  email: string | null
}

export function isSignedOutError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401
}

export async function getSession(): Promise<Session> {
  const response = await api.get<Session>('/api/v1/auth/session')
  return response.data
}

export async function signIn(password: string): Promise<Session> {
  const response = await api.post<Session>('/api/v1/auth/login', { password })
  return response.data
}

export async function signOut(): Promise<Session> {
  const response = await api.post<Session>('/api/v1/auth/logout')
  return response.data
}

// ---------------------------------------------------------------------------
// Gmail agent. Read-only: it searches and reads mail, and labels each email.
// ---------------------------------------------------------------------------

export type LabelledEmail = {
  thread_id: string
  subject: string
  sender: string | null
  date: string | null
  url: string | null
  /** The labels are null when the model could not label the email. */
  importance: Importance | null
  category: string | null
  needs_reply: boolean | null
  reason: string | null
}

export type GmailAnswer = {
  answer: string
  /** Empty when the agent answered without looking at any email. */
  tools_used: string[]
  /** Most important first. */
  emails: LabelledEmail[]
}

/** A local model reads and labels every email, so this can take a couple of minutes. */
export async function askGmail(question: string, options: { signal?: AbortSignal } = {}): Promise<GmailAnswer> {
  const response = await api.post<GmailAnswer>(
    '/api/gmail/ask',
    { question },
    { timeout: 310000, signal: options.signal },
  )
  return response.data
}
