import { Button } from '@/components/ui/button'

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="border border-line px-4 py-6">
      <p className="text-[13px] leading-6 text-ink">{message}</p>
      <Button variant="secondary" className="mt-3" onClick={onRetry}>
        Retry
      </Button>
    </div>
  )
}

export function LoadingLine({ label }: { label: string }) {
  return <p className="text-[10px] tracking-[0.12em] uppercase text-muted">{label}</p>
}
