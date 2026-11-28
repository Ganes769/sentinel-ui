import { PanelLeft } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { LogoMark } from '@/components/logo'
import { ScrambleHover } from '@/components/scramble-hover'
import { Tooltip } from '@/components/ui/tooltip'
import { UserMenu } from '@/components/user-menu'
import { useApp } from '@/context/app-context'
import { useSentinelData } from '@/context/sentinel-data'
import { primaryNav, secondaryNav, type NavItem } from '@/lib/nav'
import { cn } from '@/lib/utils'
import { useMediaQuery } from '@/lib/use-media'

function NavRow({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const { agent } = useSentinelData()
  const running = agent.data?.agent_status === 'running'
  const link = (
    <NavLink
      to={item.to}
      end={item.end}
      title={collapsed ? undefined : item.label}
      aria-label={item.label}
      className={({ isActive }) =>
        cn(
          'flex items-center text-[12px] tracking-[0.06em] uppercase text-muted transition-colors',
          collapsed ? 'justify-center px-0 py-2.5' : 'gap-2.5 px-2.5 py-2',
          isActive ? 'bg-white/[0.04] text-ink' : 'hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          <item.icon className={cn('size-3.5 shrink-0', isActive ? 'text-accent' : 'text-muted')} />
          {!collapsed && <ScrambleHover text={item.label} className="min-w-0 truncate" />}
          {!collapsed && item.to === '/activity' && (
            <span
              className={cn('ml-auto size-1.5', running ? 'bg-accent pulse-dot' : 'bg-muted')}
              aria-hidden
            />
          )}
        </>
      )}
    </NavLink>
  )

  if (!collapsed) return link
  return <Tooltip label={item.label}>{link}</Tooltip>
}

export function Sidebar() {
  const { collapsed, setCollapsed, mobileOpen, setMobileOpen } = useApp()
  const { agent } = useSentinelData()
  const status = agent.data?.agent_status
  const statusLine = agent.loading && !status
    ? 'Checking agent'
    : status === 'running'
      ? 'Agent running'
      : status
        ? `Agent ${status}`
        : 'Agent unreachable'
  const desktop = useMediaQuery('(min-width: 1024px)')
  const compact = desktop && collapsed

  return (
    <>
      {!desktop && mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/70"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        className={cn(
          'flex h-svh shrink-0 flex-col border-r border-line bg-panel',
          desktop ? (compact ? 'w-[68px]' : 'w-[240px]') : 'fixed inset-y-0 left-0 z-40 w-[240px] transition-transform',
          !desktop && !mobileOpen && '-translate-x-full',
          desktop && 'transition-[width] duration-200',
        )}
      >
        <div className={cn('flex items-center gap-2.5 px-3 py-4', compact && 'justify-center px-2')}>
          <LogoMark />
          {!compact && (
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-ink">SENTINEL AI</p>
              <p className="mt-0.5 text-[10px] tracking-[0.1em] uppercase text-muted">Personal Intelligence</p>
            </div>
          )}
          {desktop && !compact && (
            <button
              type="button"
              className="ml-auto p-1.5 text-muted hover:text-ink cursor-pointer"
              aria-label="Collapse sidebar"
              onClick={() => setCollapsed(true)}
            >
              <PanelLeft className="size-3.5" />
            </button>
          )}
        </div>

        {desktop && compact && (
          <button
            type="button"
            className="mx-auto mb-2 p-1.5 text-muted hover:text-ink cursor-pointer"
            aria-label="Expand sidebar"
            onClick={() => setCollapsed(false)}
          >
            <PanelLeft className="size-3.5" />
          </button>
        )}

        <nav className="min-h-0 flex-1 overflow-y-auto px-2" aria-label="Primary">
          <div className="space-y-0.5">
            {primaryNav.map((item) => (
              <NavRow key={item.to} item={item} collapsed={compact} />
            ))}
          </div>
          <div className="mt-6 space-y-0.5">
            {!compact && (
              <p className="px-2.5 pb-1.5 text-[10px] tracking-[0.16em] text-muted uppercase">Workspace</p>
            )}
            {secondaryNav.map((item) => (
              <NavRow key={item.to} item={item} collapsed={compact} />
            ))}
          </div>
        </nav>

        <div className={cn('border-t border-line p-2', compact && 'flex justify-center')}>
          {!compact && (
            <p className="px-2 pt-1 pb-2 text-[10px] tracking-[0.1em] uppercase text-muted">
              {statusLine}
            </p>
          )}
          <UserMenu compact={compact} />
        </div>
      </aside>
    </>
  )
}
