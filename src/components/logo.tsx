import { cn } from '@/lib/utils'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-7 shrink-0', className)} aria-hidden>
      <rect width="32" height="32" fill="#0A0A09" stroke="rgba(236,235,228,0.12)" />
      <circle cx="16" cy="16" r="8.5" fill="none" stroke="#75746C" />
      <circle cx="16" cy="16" r="4.6" fill="none" stroke="#ECEBE4" />
      <circle cx="16" cy="16" r="1.5" fill="#C8F031" />
      <path d="M16 16 L22.4 11.6" stroke="#ECEBE4" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}
