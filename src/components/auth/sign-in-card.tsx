import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useSession } from '@/context/session'

/** Password form, or setup steps when the server has no password yet. */
export function SignInCard({ reason }: { reason: string }) {
  const { session, login, refresh } = useSession()
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit() {
    if (!password || pending) return
    setPending(true)
    setError(null)
    const problem = await login(password)
    // On success the parent swaps this card for the page itself.
    if (!problem) return
    setError(problem)
    setPassword('')
    setPending(false)
  }

  if (session && !session.password_set) {
    return (
      <Card className="max-w-lg px-5 py-5">
        <h2 className="text-[15px] font-medium">Set a password first</h2>
        <p className="mt-1.5 text-[12px] leading-5 text-muted">
          {reason} In the backend project, run this, then restart the API:
        </p>
        <code className="mt-3 block overflow-x-auto border border-line bg-raised px-3 py-2.5 text-[12px] whitespace-nowrap text-ink">
          venv/bin/python scripts/set_password.py
        </code>
        <Button variant="secondary" size="sm" className="mt-3" onClick={() => void refresh()}>
          Check again
        </Button>
      </Card>
    )
  }

  return (
    <Card className="max-w-sm px-5 py-5">
      <h2 className="text-[15px] font-medium">Sign in</h2>
      <p className="mt-1.5 text-[12px] leading-5 text-muted">{reason}</p>
      <form
        className="mt-4"
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <label htmlFor="sentinel-password" className="mb-1.5 block text-[10px] tracking-[0.12em] uppercase text-muted">
          Password
        </label>
        <input
          id="sentinel-password"
          type="password"
          autoComplete="current-password"
          autoFocus
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={error !== null}
          aria-describedby={error ? 'sentinel-password-error' : undefined}
          className="h-9 w-full border border-line bg-transparent px-3 text-[13px] text-ink outline-none focus:border-accent"
        />
        {error && (
          <p id="sentinel-password-error" role="alert" className="mt-2 text-[12px] leading-5 text-accent">
            {error}
          </p>
        )}
        <Button type="submit" className="mt-3 w-full" disabled={!password || pending}>
          {pending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </Card>
  )
}
