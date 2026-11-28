import { MotionConfig } from 'framer-motion'
import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { DirectiveSheet } from '@/components/agent/directive-sheet'
import { DiscoverySheet } from '@/components/intelligence/discovery-sheet'
import { Sidebar } from '@/components/layout/sidebar'
import { TopNav } from '@/components/layout/top-nav'
import { useApp } from '@/context/app-context'
import { useSentinelData } from '@/context/sentinel-data'
import { crumbLabels } from '@/lib/nav'

export function AppShell() {
  const location = useLocation()
  const { setMobileOpen, toast } = useApp()
  const { agent } = useSentinelData()
  const agentStatus = agent.data?.agent_status

  useEffect(() => {
    setMobileOpen(false)
    const label = crumbLabels[location.pathname] ?? 'Sentinel AI'
    document.title = `${label} · Sentinel AI`
  }, [location.pathname, setMobileOpen])

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-svh overflow-hidden bg-canvas text-ink">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopNav />
          {agent.error && !agent.data && (
            <div className="border-b border-line px-5 py-2 text-[11px] tracking-[0.08em] uppercase text-muted">
              <span className="mr-2 inline-block size-1.5 bg-accent align-middle" />
              {agent.error}
            </div>
          )}
          {agentStatus && agentStatus !== 'running' && (
            <div className="border-b border-line px-5 py-2 text-[11px] tracking-[0.08em] uppercase text-muted">
              <span className="mr-2 inline-block size-1.5 bg-accent align-middle" />
              Agent is {agentStatus}. Pause and resume controls are coming soon.
            </div>
          )}
          <main className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-[1180px] px-4 py-6 sm:px-6 lg:px-8">
              <Outlet />
            </div>
          </main>
        </div>
        <DirectiveSheet />
        <DiscoverySheet />
        {toast && (
          <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 border border-line bg-raised px-4 py-2 text-[12px] tracking-[0.06em] uppercase text-ink">
            {toast}
          </div>
        )}
      </div>
    </MotionConfig>
  )
}
