import { motion } from 'framer-motion'
import { useState } from 'react'
import { MemorySearch } from '@/components/memory/memory-search'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useApp } from '@/context/app-context'
import { cn } from '@/lib/utils'
import type { MemoryStrength } from '@/types'

const strengthClass: Record<MemoryStrength, string> = {
  core: 'text-accent',
  working: 'text-ink',
  fading: 'text-muted',
}

export function MemoryPage() {
  const { memories, addMemory } = useApp()
  const [topic, setTopic] = useState('')
  const [note, setNote] = useState('')

  return (
    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
      <header className="mb-5">
        <h1 className="text-[clamp(24px,3vw,32px)] font-semibold tracking-[-0.03em]">Memory</h1>
        <p className="mt-1.5 max-w-xl text-[13px] leading-6 text-muted">
          Everything Sentinel has read and remembered, plus the standing context it uses to decide what is
          worth your attention.
        </p>
      </header>

      <div className="mb-8">
        <MemorySearch />
      </div>

      <h2 className="mb-3 text-[10px] tracking-[0.12em] uppercase text-muted">Standing context</h2>

      <Card className="mb-4 p-4">
        <form
          className="grid gap-3 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)_auto] sm:items-end"
          onSubmit={(event) => {
            event.preventDefault()
            addMemory(topic, note)
            setTopic('')
            setNote('')
          }}
        >
          <label className="block">
            <span className="mb-1.5 block text-[10px] tracking-[0.12em] uppercase text-muted">Topic</span>
            <input
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="What to remember"
              className="h-8 w-full border border-line bg-transparent px-3 text-[12px] outline-none focus:border-accent"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[10px] tracking-[0.12em] uppercase text-muted">Note</span>
            <input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="How Sentinel should use it"
              className="h-8 w-full border border-line bg-transparent px-3 text-[12px] outline-none focus:border-accent"
            />
          </label>
          <Button type="submit" disabled={!topic.trim() || !note.trim()}>
            Save
          </Button>
        </form>
      </Card>

      <ul className="space-y-2">
        {memories.map((memory) => (
          <li key={memory.id}>
            <Card className="px-4 py-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[13px] font-medium">{memory.topic}</h2>
                <span className={cn('text-[10px] tracking-[0.1em] uppercase', strengthClass[memory.strength])}>
                  {memory.strength}
                </span>
                <span className="ml-auto text-[10px] tracking-[0.08em] uppercase text-muted">
                  {memory.references} references · {memory.updated}
                </span>
              </div>
              <p className="mt-1.5 max-w-3xl text-[12px] leading-5 text-muted">{memory.note}</p>
            </Card>
          </li>
        ))}
      </ul>
    </motion.div>
  )
}
