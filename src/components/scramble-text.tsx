import { useLayoutEffect, useRef } from 'react'
import { createSlots, paintLine, paintSettled, type ScrambleMode } from '@/decode/scramble'
import { cn } from '@/lib/utils'

type ScrambleTextProps = {
  text: string
  className?: string
  mode?: ScrambleMode
  as?: 'span' | 'h1' | 'p'
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function ScrambleText({ text, className, mode = 'headline', as: Tag = 'span' }: ScrambleTextProps) {
  const visibleRef = useRef<HTMLSpanElement>(null)
  const frameRef = useRef(0)

  useLayoutEffect(() => {
    const el = visibleRef.current
    if (!el) return

    paintSettled(el, text)

    if (prefersReducedMotion() || document.hidden) return

    const slots = createSlots([''], [text], mode)
    const row = slots[0] ?? []
    let scrambleStart = performance.now()
    let hiddenAt: number | null = null

    const onVisibility = () => {
      const now = performance.now()
      if (document.hidden) {
        hiddenAt = now
        return
      }
      if (hiddenAt !== null) {
        scrambleStart += now - hiddenAt
        hiddenAt = null
      }
    }

    const tick = (now: number) => {
      if (document.hidden) {
        frameRef.current = requestAnimationFrame(tick)
        return
      }
      const done = paintLine(el, row, now - scrambleStart)
      if (!done) frameRef.current = requestAnimationFrame(tick)
    }

    document.addEventListener('visibilitychange', onVisibility)
    frameRef.current = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frameRef.current)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [text, mode])

  return (
    <Tag className={cn(className)}>
      <span className="sr-only">{text}</span>
      <span
        ref={visibleRef}
        aria-hidden="true"
        className="inline-block min-h-[1.05em] whitespace-pre tracking-[inherit] [word-spacing:inherit]"
      >
        {text}
      </span>
    </Tag>
  )
}
