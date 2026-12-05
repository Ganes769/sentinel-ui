import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/app-shell'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AppProvider } from '@/context/app-context'
import { SentinelDataProvider } from '@/context/sentinel-data'
import { ActivityPage } from '@/pages/activity'
import { AskPage } from '@/pages/ask'
import { ConnectionsPage } from '@/pages/connections'
import { FeedPage } from '@/pages/feed'
import { GithubPage } from '@/pages/github'
import { IntegrationsPage } from '@/pages/integrations'
import { MemoryPage } from '@/pages/memory'
import { OverviewPage } from '@/pages/overview'
import { ReportsPage } from '@/pages/reports'
import { SettingsPage } from '@/pages/settings'
import { DecodePoster } from '@/pages/decode-poster'
import { SourcesPage } from '@/pages/sources'

export default function App() {
  return (
    <AppProvider>
      <SentinelDataProvider>
        <TooltipProvider>
          <BrowserRouter>
            <Routes>
              <Route path="decode" element={<DecodePoster />} />
              <Route element={<AppShell />}>
                <Route index element={<OverviewPage />} />
                <Route path="feed" element={<FeedPage />} />
                <Route path="ask" element={<AskPage />} />
                <Route path="activity" element={<ActivityPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="sources" element={<SourcesPage />} />
                <Route path="integrations" element={<IntegrationsPage />} />
                <Route path="integrations/github" element={<GithubPage />} />
                <Route path="memory" element={<MemoryPage />} />
                <Route path="connections" element={<ConnectionsPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </SentinelDataProvider>
    </AppProvider>
  )
}
