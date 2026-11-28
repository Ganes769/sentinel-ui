import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-none border px-1.5 py-0.5 text-[10px] font-medium tracking-[0.12em] uppercase leading-4',
        className,
      )}
      {...props}
    />
  )
}
