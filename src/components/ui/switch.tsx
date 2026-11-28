import * as SwitchPrimitive from '@radix-ui/react-switch'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        'relative h-5 w-9 shrink-0 cursor-pointer rounded-none border border-line bg-transparent transition-colors outline-none data-[state=checked]:border-accent data-[state=checked]:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="block size-3.5 translate-x-0.5 rounded-none bg-muted transition-transform data-[state=checked]:translate-x-[18px] data-[state=checked]:bg-canvas" />
    </SwitchPrimitive.Root>
  )
}
