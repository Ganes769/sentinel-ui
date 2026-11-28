import { motion, useReducedMotion } from 'framer-motion'
import { Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { useApp } from '@/context/app-context'
import { useSentinelData } from '@/context/sentinel-data'
import {
  chatSuggestions,
  createUserMessage,
  replyToSentinel,
  welcomeMessage,
} from '@/lib/sentinel-chat'
import { cn } from '@/lib/utils'

export function DirectiveSheet() {
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const {
    directiveOpen,
    setDirectiveOpen,
    chatMessages,
    appendChat,
    setSelectedDiscovery,
  } = useApp()
  const { agent, discoveries, themes, activity } = useSentinelData()
  const [text, setText] = useState('')
  const [typing, setTyping] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const welcomedRef = useRef(false)

  useEffect(() => {
    if (!directiveOpen) return
    if (!welcomedRef.current && chatMessages.length === 0) {
      welcomedRef.current = true
      appendChat(
        welcomeMessage({
          agent: agent.data,
          discoveries: discoveries.data,
          themes: themes.data,
          activity: activity.data,
        }),
      )
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 120)
    return () => window.clearTimeout(timer)
  }, [
    directiveOpen,
    chatMessages.length,
    appendChat,
    agent.data,
    discoveries.data,
    themes.data,
    activity.data,
  ])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'end' })
  }, [chatMessages, typing, reduceMotion, directiveOpen])

  function send(value: string) {
    const cleaned = value.trim()
    if (!cleaned || typing) return
    const snapshot = {
      agent: agent.data,
      discoveries: discoveries.data,
      themes: themes.data,
      activity: activity.data,
    }
    appendChat(createUserMessage(cleaned))
    setText('')
    setTyping(true)
    window.setTimeout(() => {
      appendChat(replyToSentinel(cleaned, snapshot))
      setTyping(false)
    }, reduceMotion ? 0 : 450)
  }

  function onLink(discoveryId?: number, href?: string) {
    if (typeof discoveryId === 'number') {
      const match = discoveries.data?.discoveries.find((item) => item.id === discoveryId)
      if (match) {
        setSelectedDiscovery(match)
        return
      }
    }
    if (!href) return
    if (href.startsWith('/')) {
      setDirectiveOpen(false)
      navigate(href)
      return
    }
    window.open(href, '_blank', 'noreferrer')
  }

  return (
    <Sheet
      open={directiveOpen}
      onOpenChange={setDirectiveOpen}
      title="Talk to Sentinel"
      description="Interactive chat grounded in the live monitor. Remote agent chat is coming soon."
      bodyClassName="!py-0"
      footer={
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault()
            send(text)
          }}
        >
          {chatMessages.length <= 2 && (
            <div className="flex flex-wrap gap-1.5">
              {chatSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="border border-line px-2.5 py-1 text-[10px] tracking-[0.08em] uppercase text-muted hover:text-ink cursor-pointer"
                  onClick={() => send(suggestion)}
                  disabled={typing}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
          <label className="sr-only" htmlFor="sentinel-chat">
            Message Sentinel
          </label>
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              id="sentinel-chat"
              value={text}
              rows={2}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  send(text)
                }
              }}
              placeholder="Ask about discoveries, the last run, themes…"
              className="min-h-[64px] w-full resize-none border border-line bg-transparent px-3 py-2.5 text-[13px] text-ink outline-none placeholder:text-muted focus:border-accent"
            />
            <Button type="submit" disabled={!text.trim() || typing} aria-label="Send message">
              <Send className="size-3.5" />
            </Button>
          </div>
        </form>
      }
    >
      <div className="flex min-h-full flex-col gap-3 py-5" aria-live="polite">
        {chatMessages.map((message) => (
          <motion.div
            key={message.id}
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className={cn('flex', message.role === 'user' ? 'justify-end' : 'justify-start')}
          >
            <div
              className={cn(
                'max-w-[92%] border px-3 py-2.5',
                message.role === 'user' ? 'border-accent/40 bg-accent/5' : 'border-line bg-raised',
              )}
            >
              <p className="text-[10px] tracking-[0.12em] uppercase text-muted">
                {message.role === 'user' ? 'You' : 'Sentinel'} · {message.time}
              </p>
              <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-6 text-ink">{message.text}</p>
              {message.links && message.links.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {message.links.map((link) => (
                    <button
                      key={`${message.id}-${link.label}`}
                      type="button"
                      className="border border-line px-2 py-1 text-left text-[10px] tracking-[0.08em] uppercase text-muted hover:text-ink cursor-pointer"
                      onClick={() => onLink(link.discoveryId, link.href)}
                    >
                      {link.label.length > 42 ? `${link.label.slice(0, 42)}…` : link.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        ))}

        {typing && (
          <div className="flex justify-start">
            <div className="border border-line bg-raised px-3 py-2.5">
              <p className="text-[10px] tracking-[0.12em] uppercase text-muted">Sentinel</p>
              <p className="mt-1.5 flex items-center gap-1 text-[13px] text-muted">
                <span className="size-1.5 bg-accent pulse-dot" />
                Thinking…
              </p>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </Sheet>
  )
}
