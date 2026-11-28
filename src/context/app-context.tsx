import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { initialMemories, initialNotices } from '@/data/mock'
import type { ChatMessage } from '@/lib/sentinel-chat'
import type { LiveDiscovery } from '@/services/api'
import type { MemoryItem, Notice } from '@/types'

type AppContextValue = {
  collapsed: boolean
  setCollapsed: (value: boolean) => void
  mobileOpen: boolean
  setMobileOpen: (value: boolean) => void
  directiveOpen: boolean
  setDirectiveOpen: (value: boolean) => void
  chatMessages: ChatMessage[]
  appendChat: (message: ChatMessage) => void
  clearChat: () => void
  notices: Notice[]
  markAllRead: () => void
  markRead: (id: string) => void
  memories: MemoryItem[]
  addMemory: (topic: string, note: string) => void
  selectedDiscovery: LiveDiscovery | null
  setSelectedDiscovery: (discovery: LiveDiscovery | null) => void
  toast: string | null
  notify: (message: string) => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sentinel-sidebar') === '1')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [directiveOpen, setDirectiveOpen] = useState(false)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [notices, setNotices] = useState<Notice[]>(initialNotices)
  const [memories, setMemories] = useState<MemoryItem[]>(initialMemories)
  const [selectedDiscovery, setSelectedDiscovery] = useState<LiveDiscovery | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    localStorage.setItem('sentinel-sidebar', collapsed ? '1' : '0')
  }, [collapsed])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const value = useMemo<AppContextValue>(
    () => ({
      collapsed,
      setCollapsed,
      mobileOpen,
      setMobileOpen,
      directiveOpen,
      setDirectiveOpen,
      chatMessages,
      appendChat: (message) => setChatMessages((current) => [...current, message]),
      clearChat: () => setChatMessages([]),
      notices,
      markAllRead: () => setNotices((current) => current.map((notice) => ({ ...notice, unread: false }))),
      markRead: (id: string) =>
        setNotices((current) =>
          current.map((notice) => (notice.id === id ? { ...notice, unread: false } : notice)),
        ),
      memories,
      addMemory: (topic: string, note: string) => {
        const cleanedTopic = topic.trim()
        const cleanedNote = note.trim()
        if (!cleanedTopic || !cleanedNote) return
        setMemories((current) => [
          {
            id: crypto.randomUUID(),
            topic: cleanedTopic,
            note: cleanedNote,
            strength: 'working',
            updated: 'Just now',
            references: 0,
          },
          ...current,
        ])
        setToast('Saved to Sentinel memory')
      },
      selectedDiscovery,
      setSelectedDiscovery,
      toast,
      notify: setToast,
    }),
    [
      collapsed,
      mobileOpen,
      directiveOpen,
      chatMessages,
      notices,
      memories,
      selectedDiscovery,
      toast,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used within AppProvider')
  return context
}
