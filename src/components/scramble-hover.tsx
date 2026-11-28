import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { createSlots, paintLine, paintSettled } from '@/decode/scramble'

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function ScrambleHover({ text, className }: { text: string; className?: string }) {
  const textRef = useRef<HTMLSpanElement>(null)
  const frameRef = useRef(0)
  const busyRef = useRef(false)

  useLayoutEffect(() => {
    const el = textRef.current
    if (!el) return
    paintSettled(el, text)
    return () => cancelAnimationFrame(frameRef.current)
  }, [text])

  function play() {
    if (prefersReducedMotion() || busyRef.current) return
    const el = textRef.current
    if (!el) return
    busyRef.current = true
    const slots = createSlots([text], [text], 'nav')
    const row = slots[0] ?? []
    const started = performance.now()

    const tick = (now: number) => {
      const done = paintLine(el, row, now - started)
      if (!done) {
        frameRef.current = requestAnimationFrame(tick)
        return
      }
      busyRef.current = false
    }

    frameRef.current = requestAnimationFrame(tick)
  }

  return (
    <span className={className} onMouseEnter={play} onFocus={play}>
      <span ref={textRef} aria-hidden="true" className="inline-block whitespace-pre" />
    </span>
  )
}

export function withScrambleLabel(children: ReactNode) {
  return children
}
