import { sources as catalog } from '@/data/mock'
import type { Source, SourceStatus } from '@/types'

const STORAGE_KEY = 'sentinel-source-enabled'

/** Backend ingestion keys for the two live monitors. */
export const liveSourceIds = ['openai', 'arxiv'] as const
export type LiveSourceId = (typeof liveSourceIds)[number]

export const liveSourceApiName: Record<LiveSourceId, string> = {
  openai: 'openai_news',
  arxiv: 'arXiv',
}

function defaultEnabled(): Record<string, boolean> {
  return Object.fromEntries(catalog.map((source) => [source.id, source.status !== 'paused']))
}

export function readSourceEnabled(): Record<string, boolean> {
  const defaults = defaultEnabled()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw) as Record<string, unknown>
    const next = { ...defaults }
    for (const [id, value] of Object.entries(parsed)) {
      if (typeof value === 'boolean' && id in next) next[id] = value
    }
    return next
  } catch {
    return defaults
  }
}

export function writeSourceEnabled(enabled: Record<string, boolean>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(enabled))
}

export function isLiveSource(id: string): id is LiveSourceId {
  return liveSourceIds.includes(id as LiveSourceId)
}

export function withEnabledStatus(
  source: Source,
  enabled: boolean,
  liveSignals?: number,
): Source {
  const status: SourceStatus = enabled
    ? source.status === 'paused'
      ? 'healthy'
      : source.status
    : 'paused'

  return {
    ...source,
    status,
    signals: liveSignals ?? source.signals,
  }
}
