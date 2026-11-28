export const glyphs = '#%&*+=-_/\\<>[]{}?!$@0123456789'

export type Slot = {
  start: number
  end: number
  from: string
  to: string
  glyph: string
  glyphAt: number
}

export type ScrambleMode = 'headline' | 'nav'

const timing = {
  headline: { step: 28, jitter: 120, duration: 180, durationJitter: 420 },
  nav: { step: 22, jitter: 60, duration: 120, durationJitter: 200 },
} as const

export function createSlots(from: readonly string[], to: readonly string[], mode: ScrambleMode): Slot[][] {
  const { step, jitter, duration, durationJitter } = timing[mode]
  let index = 0
  return from.map((line, lineIndex) => {
    const target = to[lineIndex] ?? ''
    const length = Math.max(line.length, target.length)
    const row: Slot[] = []
    for (let i = 0; i < length; i += 1) {
      const start = index * step + Math.random() * jitter
      row.push({
        start,
        end: start + duration + Math.random() * durationJitter,
        from: line[i] ?? '',
        to: target[i] ?? '',
        glyph: '',
        glyphAt: -1,
      })
      index += 1
    }
    return row
  })
}

export function paintLine(el: HTMLElement, slots: Slot[], elapsed: number) {
  const fragment = document.createDocumentFragment()
  let done = true

  for (const slot of slots) {
    if (elapsed < slot.end) done = false

    if (slot.from === ' ' && slot.to === ' ') {
      fragment.append(document.createTextNode(' '))
      continue
    }

    if (elapsed < slot.start) {
      if (slot.from) fragment.append(document.createTextNode(slot.from))
      continue
    }

    if (elapsed >= slot.end) {
      if (slot.to) fragment.append(document.createTextNode(slot.to))
      continue
    }

    if (slot.glyphAt < 0 || elapsed - slot.glyphAt >= 50) {
      slot.glyph = glyphs[Math.floor(Math.random() * glyphs.length)] ?? '#'
      slot.glyphAt = elapsed
    }

    const dud = document.createElement('span')
    dud.className = 'dud'
    dud.textContent = slot.glyph
    fragment.append(dud)
  }

  el.replaceChildren(fragment)
  return done
}

export function paintSettled(el: HTMLElement, text: string) {
  el.replaceChildren(document.createTextNode(text))
}

export function countProgress(slots: readonly Slot[][], elapsed: number) {
  let total = 0
  let resolved = 0
  let done = true

  for (const row of slots) {
    for (const slot of row) {
      if (elapsed < slot.end) done = false
      if (slot.to !== '' && slot.to !== ' ') {
        total += 1
        if (elapsed >= slot.end) resolved += 1
      }
    }
  }

  return { total, resolved, done }
}
