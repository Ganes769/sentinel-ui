import { useEffect, useLayoutEffect, useRef } from 'react'
import '../decode/decode.css'
import { holdMs, navWords, phrases } from '../decode/phrases'
import { countProgress, createSlots, paintLine, paintSettled, type Slot } from '../decode/scramble'

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function NavLink({ word }: { word: string }) {
  const textRef = useRef<HTMLSpanElement>(null)
  const frameRef = useRef(0)
  const busyRef = useRef(false)

  useLayoutEffect(() => {
    const el = textRef.current
    if (!el) return
    paintSettled(el, word)
    return () => cancelAnimationFrame(frameRef.current)
  }, [word])

  function play() {
    if (prefersReducedMotion() || busyRef.current) return
    const el = textRef.current
    if (!el) return
    busyRef.current = true
    const slots = createSlots([word], [word], 'nav')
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
    <a
      href={`#${word.toLowerCase()}`}
      aria-label={word}
      onMouseEnter={play}
      onFocus={play}
      onClick={(event) => event.preventDefault()}
    >
      <span ref={textRef} aria-hidden="true" />
    </a>
  )
}

export function DecodePoster() {
  const lineOneRef = useRef<HTMLSpanElement>(null)
  const lineTwoRef = useRef<HTMLSpanElement>(null)
  const statusWordRef = useRef<HTMLSpanElement>(null)
  const resolvedRef = useRef<HTMLSpanElement>(null)
  const totalRef = useRef<HTMLSpanElement>(null)
  const phraseRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const previousTitle = document.title
    document.title = 'decode/'
    return () => {
      document.title = previousTitle
    }
  }, [])

  useEffect(() => {
    const lines = [lineOneRef.current, lineTwoRef.current]
    const statusWord = statusWordRef.current
    const resolvedEl = resolvedRef.current
    const totalEl = totalRef.current
    const phraseEl = phraseRef.current
    if (lines.some((line) => !line) || !statusWord || !resolvedEl || !totalEl || !phraseEl) return

    const targets = lines as HTMLElement[]

    const writeStatus = (resolved: number, total: number, done: boolean, phraseNumber: number) => {
      statusWord.textContent = done ? 'Locked' : 'Decoding'
      resolvedEl.textContent = String(done ? total : resolved)
      totalEl.textContent = String(total)
      phraseEl.textContent = String(phraseNumber)
    }

    const showPhrase = (index: number) => {
      const phrase = phrases[index] ?? phrases[0]
      targets.forEach((line, lineIndex) => paintSettled(line, phrase[lineIndex]))
      const total = countProgress(createSlots(['', ''], [...phrase], 'headline'), Number.POSITIVE_INFINITY).total
      writeStatus(total, total, true, 1)
    }

    if (prefersReducedMotion()) {
      showPhrase(0)
      return
    }

    let phraseIndex = 0
    let slots: Slot[][] = createSlots(['', ''], [...phrases[0]], 'headline')
    let scrambleStart = performance.now()
    let holdStart: number | null = null
    let hiddenAt: number | null = document.hidden ? performance.now() : null
    let frame = 0

    const shiftClock = (drift: number) => {
      scrambleStart += drift
      if (holdStart !== null) holdStart += drift
    }

    const onVisibility = () => {
      const now = performance.now()
      if (document.hidden) {
        hiddenAt = now
        return
      }
      if (hiddenAt !== null) {
        shiftClock(now - hiddenAt)
        hiddenAt = null
      }
    }

    const paint = (elapsed: number) => {
      let done = true
      slots.forEach((row, index) => {
        const line = targets[index]
        if (!line) return
        if (!paintLine(line, row, elapsed)) done = false
      })
      const progress = countProgress(slots, elapsed)
      writeStatus(progress.resolved, progress.total, done, phraseIndex + 1)
      return done
    }

    const tick = (now: number) => {
      if (!document.hidden) {
        if (holdStart === null) {
          const done = paint(now - scrambleStart)
          if (done) holdStart = now
        } else if (now - holdStart >= holdMs) {
          const previous = phrases[phraseIndex] ?? phrases[0]
          phraseIndex = (phraseIndex + 1) % phrases.length
          const next = phrases[phraseIndex] ?? phrases[0]
          slots = createSlots([...previous], [...next], 'headline')
          scrambleStart = now
          holdStart = null
          paint(0)
        }
      }
      frame = requestAnimationFrame(tick)
    }

    document.addEventListener('visibilitychange', onVisibility)
    paint(0)
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <div className="decode-page">
      <header className="decode-header">
        <p className="wordmark">decode/</p>
        <nav className="decode-nav" aria-label="Primary">
          {navWords.map((word) => (
            <NavLink key={word} word={word} />
          ))}
        </nav>
      </header>

      <main className="decode-main">
        <span className="mark mark-tl" aria-hidden="true">+</span>
        <span className="mark mark-tr" aria-hidden="true">+</span>
        <span className="mark mark-bl" aria-hidden="true">+</span>
        <span className="mark mark-br" aria-hidden="true">+</span>
        <div className="decode-copy">
          <p className="transmission">
            <span className="signal" aria-hidden="true" />
            Transmission 04 / 07
          </p>
          <h1>
            <span className="sr-only">Ship the strange idea.</span>
            <span className="lines" aria-hidden="true">
              <span className="line" ref={lineOneRef} />
              <span className="line" ref={lineTwoRef} />
            </span>
          </h1>
          <p className="lede">
            A tiny text effect for headlines and menus. Characters resolve left to right out of a cipher of glyphs, then hold.
          </p>
        </div>
      </main>

      <footer className="decode-footer">
        <p aria-hidden="true">
          <span ref={statusWordRef}>Decoding</span> <span className="num" ref={resolvedRef}>0</span>/
          <span className="num" ref={totalRef}>19</span>
        </p>
        <p aria-hidden="true">
          Phrase <span className="num" ref={phraseRef}>1</span> / <span className="num">4</span>
        </p>
      </footer>
    </div>
  )
}
