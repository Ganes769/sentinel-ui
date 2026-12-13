import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Markdown } from '@/components/ask/markdown'
import { SignInCard } from '@/components/auth/sign-in-card'
import { EmailList } from '@/components/gmail/email-list'
import { LoadError, LoadingLine } from '@/components/intelligence/load-state'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useSession } from '@/context/session'
import { useGmailConnection } from '@/lib/use-gmail-connection'
import { apiDetailMessage, askGmail, isSignedOutError, type GmailAnswer } from '@/services/api'

const EXAMPLE_QUESTIONS = [
  'What are my 5 latest emails about?',
  'Which of my 10 latest emails are important?',
  'Find emails about interviews from the last 7 days.',
  'Do any of my unread emails need a reply?',
]

type Exchange = { id: string; question: string; answer: GmailAnswer | null; error: string | null }

export function GmailPage() {
  const { session, error, refresh } = useSession()

  return (
    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
      <Link
        to="/integrations"
        className="mb-3 inline-flex items-center gap-1.5 text-[10px] tracking-[0.1em] uppercase text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3" />
        Personal Integrations
      </Link>
      <header className="mb-5">
        <h1 className="text-[clamp(24px,3vw,32px)] font-semibold tracking-[-0.03em]">Gmail</h1>
        <p className="mt-1.5 max-w-xl text-[13px] leading-6 text-muted">
          Ask about your inbox. Sentinel reads the emails it needs and labels each one by importance and
          category. The model runs on the Sentinel server, and it cannot send or change anything here.
        </p>
      </header>

      {session?.authenticated ? (
        <GmailWorkspace />
      ) : session ? (
        <SignInCard reason="Your email is private, so this page needs your Sentinel password." />
      ) : error ? (
        <LoadError message={error} onRetry={() => void refresh()} />
      ) : (
        <LoadingLine label="Checking your session…" />
      )}
    </motion.div>
  )
}

function GmailWorkspace() {
  const { connection, loading, busy, error, refresh, connect } = useGmailConnection(true)

  if (loading) return <LoadingLine label="Checking the Gmail connection…" />
  if (!connection) {
    return <LoadError message={error ?? 'Could not load the Gmail connection.'} onRetry={() => void refresh()} />
  }
  if (!connection.connected) {
    const expired = connection.status === 'reconnect_required'
    return (
      <Card className="max-w-lg px-5 py-5">
        <h2 className="text-[15px] font-medium">{expired ? 'Reconnect Gmail' : 'Connect Gmail'}</h2>
        <p className="mt-1.5 text-[12px] leading-5 text-muted">
          {connection.connectable === false
            ? 'Google sign-in is not configured on the server.'
            : expired
              ? 'Google access expired or was revoked.'
              : 'Sentinel needs access to your mailbox before it can answer questions.'}
        </p>
        <Button
          className="mt-3"
          onClick={connect}
          disabled={busy !== null || connection.connectable === false}
        >
          {busy === 'connecting' ? 'Redirecting…' : expired ? 'Reconnect Gmail' : 'Connect Gmail'}
        </Button>
      </Card>
    )
  }
  return <AskInbox account={connection.account_email} onNotConnected={refresh} />
}

function AskInbox({ account, onNotConnected }: { account: string | null; onNotConnected: () => Promise<void> }) {
  const { refresh: refreshSession } = useSession()
  const reduceMotion = useReducedMotion()
  const [exchanges, setExchanges] = useState<Exchange[]>([])
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(false)
  const inFlight = useRef<AbortController | null>(null)
  const latestRef = useRef<HTMLElement>(null)

  useEffect(() => () => inFlight.current?.abort(), [])

  // Show the newest question with its answer below it, not the end of a long answer.
  useEffect(() => {
    if (exchanges.length === 0) return
    latestRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
  }, [exchanges, reduceMotion])

  async function ask(value: string, retryId?: string) {
    const question = value.trim()
    if (!question || inFlight.current) return
    const controller = new AbortController()
    inFlight.current = controller
    const id = retryId ?? crypto.randomUUID()
    const entry: Exchange = { id, question, answer: null, error: null }
    setExchanges((current) => [...current.filter((item) => item.id !== id), entry])
    if (!retryId) setInput('')
    setPending(true)

    let result: Partial<Exchange>
    try {
      result = { answer: await askGmail(question, { signal: controller.signal }) }
    } catch (error) {
      if (controller.signal.aborted) return
      if (isSignedOutError(error)) {
        // The session ended: this brings the sign-in form back.
        void refreshSession()
        return
      }
      result = { error: apiDetailMessage(error) }
      // If Google access was revoked, this swaps in the reconnect card.
      void onNotConnected()
    }
    inFlight.current = null
    setPending(false)
    setExchanges((current) => current.map((item) => (item.id === id ? { ...item, ...result } : item)))
  }

  return (
    <>
      {account && (
        <p className="mb-4 text-[10px] tracking-[0.12em] uppercase text-muted">
          <span className="mr-1.5 inline-block size-1.5 bg-accent align-middle" />
          Connected
          <span className="normal-case tracking-normal"> · {account}</span>
        </p>
      )}

      <form
        className="mb-5 flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          void ask(input)
        }}
      >
        <label className="sr-only" htmlFor="ask-gmail-input">
          Ask about your email
        </label>
        <textarea
          id="ask-gmail-input"
          value={input}
          rows={2}
          maxLength={2000}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              void ask(input)
            }
          }}
          placeholder="Ask about your email…  (Shift+Enter for a new line)"
          className="min-h-[64px] w-full resize-none border border-line bg-transparent px-3 py-2.5 text-[13px] text-ink outline-none placeholder:text-muted focus:border-accent"
        />
        <Button type="submit" disabled={!input.trim() || pending} aria-label="Send question">
          <Send className="size-3.5" />
        </Button>
      </form>

      {exchanges.length === 0 && (
        <Card className="px-5 py-6">
          <p className="text-[10px] tracking-[0.12em] uppercase text-muted">Try asking</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {EXAMPLE_QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => void ask(question)}
                className="cursor-pointer border border-line px-3 py-2.5 text-left text-[12px] leading-5 text-ink transition-colors hover:border-accent/60"
              >
                {question}
              </button>
            ))}
          </div>
          <p className="mt-4 text-[12px] leading-5 text-muted">
            Each question is answered on its own, so include the details you need.
          </p>
        </Card>
      )}

      <div className="space-y-6" aria-live="polite">
        {exchanges.map((exchange, index) => (
          <section
            key={exchange.id}
            ref={index === exchanges.length - 1 ? latestRef : undefined}
            aria-label={exchange.question}
            className="scroll-mt-4"
          >
            <p className="mb-3 border-l-2 border-accent pl-3 text-[13px] leading-6 whitespace-pre-wrap text-ink">
              {exchange.question}
            </p>
            {exchange.answer ? (
              <AnswerView answer={exchange.answer} />
            ) : exchange.error ? (
              <div role="alert" className="border border-line px-4 py-3">
                <p className="text-[12px] leading-5 text-ink">{exchange.error}</p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-2.5"
                  disabled={pending}
                  onClick={() => void ask(exchange.question, exchange.id)}
                >
                  Retry
                </Button>
              </div>
            ) : (
              <p className="flex items-center gap-2 text-[12px] leading-5 text-muted">
                <span className="size-1.5 shrink-0 bg-accent pulse-dot" aria-hidden />
                Reading and labelling your email. This usually takes 30 seconds to 2 minutes.
              </p>
            )}
          </section>
        ))}
      </div>
    </>
  )
}

function AnswerView({ answer }: { answer: GmailAnswer }) {
  return (
    <div className="space-y-3">
      <Card className="px-4 py-3.5">
        {answer.tools_used.length === 0 && (
          <p className="mb-2 text-[12px] leading-5 text-accent">
            Sentinel did not look at your email for this answer, so do not rely on it.
          </p>
        )}
        <Markdown text={answer.answer} hasSource={() => false} sourceTitle={() => undefined} onCite={() => {}} />
      </Card>
      {answer.emails.length > 0 && (
        <div>
          <h2 className="mb-2 text-[10px] tracking-[0.12em] uppercase text-muted">
            {answer.emails.length === 1 ? '1 email' : `${answer.emails.length} emails`} · most important first
          </h2>
          <EmailList emails={answer.emails} />
        </div>
      )}
    </div>
  )
}
