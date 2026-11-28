import * as Popover from '@radix-ui/react-popover'
import { Bell, ChevronRight, PanelLeft, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { UserMenu } from '@/components/user-menu'
import { useApp } from '@/context/app-context'
import { useSentinelData } from '@/context/sentinel-data'
import { reports, sources } from '@/data/mock'
import { latestDiscoveries, sortDiscoveries } from '@/lib/discoveries'
import { formatRelative, formatSourceName, titleCaseStatus } from '@/lib/format'
import { crumbLabels } from '@/lib/nav'
import { noticeDot } from '@/lib/presentation'
import { cn } from '@/lib/utils'
import { useMediaQuery } from '@/lib/use-media'

export function TopNav() {
  const location = useLocation()
  const navigate = useNavigate()
  const desktop = useMediaQuery('(min-width: 1024px)')
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [noticeOpen, setNoticeOpen] = useState(false)
  const {
    collapsed,
    setCollapsed,
    setMobileOpen,
    notices,
    markAllRead,
    markRead,
    setSelectedDiscovery,
  } = useApp()
  const { agent, discoveries: discoveryState } = useSentinelData()
  const discoveryItems = discoveryState.data?.discoveries
  const agentStatus = agent.data?.agent_status ?? null
  const running = agentStatus === 'running'

  const crumb = crumbLabels[location.pathname] ?? 'Overview'
  const unread = notices.filter((notice) => notice.unread).length

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const match = (value: string) => value.toLowerCase().includes(q)
    return {
      discoveries: (q
        ? sortDiscoveries(
            (discoveryItems ?? []).filter((item) => match(`${item.title} ${item.source_name} ${item.summary}`)),
          )
        : latestDiscoveries(discoveryItems ?? [], 3)
      ).slice(0, 4),
      reports: (q ? reports.filter((item) => match(item.title)) : []).slice(0, 3),
      sources: (q ? sources.filter((item) => match(item.name)) : []).slice(0, 3),
    }
  }, [query, discoveryItems])

  const empty =
    query.trim().length > 0 &&
    results.discoveries.length + results.reports.length + results.sources.length === 0

  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line bg-canvas px-3 sm:px-5">
      <button
        type="button"
        className="p-1.5 text-muted hover:text-ink cursor-pointer lg:hidden"
        aria-label="Open navigation"
        onClick={() => (desktop ? setCollapsed(!collapsed) : setMobileOpen(true))}
      >
        <PanelLeft className="size-3.5" />
      </button>

      <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-[11px] tracking-[0.1em] uppercase md:flex">
        <span className="text-muted">Sentinel</span>
        <ChevronRight className="size-3 text-muted" />
        <span className="truncate text-ink">{crumb}</span>
      </nav>

      <div className="relative ml-auto w-full max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          placeholder="Search intelligence"
          aria-label="Search intelligence"
          className="h-8 w-full border border-line bg-transparent pr-14 pl-9 text-[12px] text-ink outline-none placeholder:text-muted focus:border-accent"
        />
        <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 border border-line px-1.5 py-0.5 text-[10px] tracking-[0.08em] text-muted sm:inline">
          ⌘K
        </kbd>
        {open && (
          <div className="absolute top-[calc(100%+8px)] right-0 z-30 w-full overflow-hidden border border-line bg-raised">
            {empty ? (
              <p className="px-3 py-6 text-center text-[12px] text-muted">Nothing matched that search.</p>
            ) : (
              <div className="max-h-80 overflow-y-auto py-1">
                <ResultGroup label={query.trim() ? 'Discoveries' : 'Recent discoveries'}>
                  {results.discoveries.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="flex w-full flex-col px-3 py-2 text-left hover:bg-white/[0.03] cursor-pointer"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setSelectedDiscovery(item)
                        setOpen(false)
                        setQuery('')
                      }}
                    >
                      <span className="text-[12px] text-ink">{item.title}</span>
                      <span className="text-[10px] tracking-[0.06em] uppercase text-muted">
                        {formatSourceName(item.source_name)} · {formatRelative(item.published_at)}
                      </span>
                    </button>
                  ))}
                </ResultGroup>
                {results.reports.length > 0 && (
                  <ResultGroup label="Reports">
                    {results.reports.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="flex w-full px-3 py-2 text-left text-[12px] text-ink hover:bg-white/[0.03] cursor-pointer"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => {
                          navigate(`/reports?id=${item.id}`)
                          setOpen(false)
                          setQuery('')
                        }}
                      >
                        {item.title}
                      </button>
                    ))}
                  </ResultGroup>
                )}
                {results.sources.length > 0 && (
                  <ResultGroup label="Sources">
                    {results.sources.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="flex w-full px-3 py-2 text-left text-[12px] text-ink hover:bg-white/[0.03] cursor-pointer"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => {
                          navigate(`/sources?q=${encodeURIComponent(item.name)}`)
                          setOpen(false)
                          setQuery('')
                        }}
                      >
                        {item.name}
                      </button>
                    ))}
                  </ResultGroup>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <Popover.Root open={noticeOpen} onOpenChange={setNoticeOpen}>
        <Popover.Trigger
          className="relative p-2 text-muted hover:text-ink cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          aria-label={unread ? `${unread} unread notifications` : 'Notifications'}
        >
          <Bell className="size-3.5" />
          {unread > 0 && (
            <span className="absolute top-1 right-1 flex h-3.5 min-w-3.5 items-center justify-center bg-accent px-1 text-[9px] font-semibold text-canvas">
              {unread}
            </span>
          )}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="end"
            sideOffset={8}
            className="menu-in z-50 w-[340px] border border-line bg-raised p-1"
          >
            <div className="flex items-center justify-between px-2.5 py-2">
              <p className="text-[11px] font-medium tracking-[0.12em] uppercase">Notifications</p>
              <button
                type="button"
                className="text-[10px] tracking-[0.08em] uppercase text-muted hover:text-ink cursor-pointer disabled:opacity-40"
                disabled={unread === 0}
                onClick={markAllRead}
              >
                Mark all read
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notices.map((notice) => (
                <button
                  key={notice.id}
                  type="button"
                  className="flex w-full gap-2.5 px-2.5 py-2.5 text-left hover:bg-white/[0.03] cursor-pointer"
                  onClick={() => {
                    markRead(notice.id)
                    setNoticeOpen(false)
                    if (notice.href) navigate(notice.href)
                  }}
                >
                  <span className={cn('mt-1.5 size-1.5 shrink-0', noticeDot[notice.tone])} />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className={cn('text-[12px]', notice.unread ? 'text-ink' : 'text-muted')}>
                        {notice.title}
                      </span>
                      {notice.unread && <span className="size-1.5 bg-accent" />}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-4 text-muted">{notice.body}</span>
                    <span className="mt-1 block text-[10px] tracking-[0.08em] uppercase text-muted">{notice.time}</span>
                  </span>
                </button>
              ))}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      <Link
        to="/activity"
        className="hidden items-center gap-2 border border-line px-2.5 py-1 text-[10px] tracking-[0.12em] uppercase text-ink sm:flex"
      >
        <span className={cn('size-1.5', running ? 'bg-accent pulse-dot' : 'bg-muted')} />
        {agent.loading && !agentStatus ? 'Checking' : agentStatus ? titleCaseStatus(agentStatus) : 'Offline'}
      </Link>

      <div className="hidden sm:block">
        <UserMenu compact />
      </div>
    </header>
  )
}

function ResultGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="py-1">
      <p className="px-3 py-1 text-[10px] tracking-[0.14em] text-muted uppercase">{label}</p>
      {children}
    </div>
  )
}
