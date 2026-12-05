import { Fragment, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * A small markdown renderer for Sentinel answers. It covers what the model
 * writes in practice (paragraphs, headings, lists, quotes, code, bold, italic,
 * links) and turns citations such as [1] or [2][3] into chips. It builds React
 * nodes directly, so model output never reaches the DOM as raw HTML.
 */

export type CitationProps = {
  n: number
  /** Whether the answer's source list has this number. */
  known: boolean
  title?: string
  onCite: (n: number) => void
}

type Options = {
  hasSource: (n: number) => boolean
  sourceTitle: (n: number) => string | undefined
  onCite: (n: number) => void
}

function CitationChip({ n, known, title, onCite }: CitationProps) {
  return (
    <button
      type="button"
      onClick={() => onCite(n)}
      disabled={!known}
      title={title ? `[${n}] ${title}` : `Source ${n}`}
      aria-label={title ? `Source ${n}: ${title}` : `Source ${n}`}
      className={cn(
        'mx-0.5 inline-flex h-4 min-w-4 -translate-y-px items-center justify-center border px-1 align-middle text-[9px] leading-none tabular-nums transition-colors',
        known
          ? 'cursor-pointer border-accent/40 text-accent hover:bg-accent hover:text-canvas'
          : 'border-line text-muted',
      )}
    >
      {n}
    </button>
  )
}

const SAFE_URL = /^(https?:|mailto:)/i

// Order matters: code first so nothing inside backticks is parsed, then links
// (whose text may itself look like a citation), then citations, then emphasis.
const INLINE =
  /(`[^`\n]+`)|\[([^\]\n]+)\]\(([^)\s]+)\)|\[(\d+(?:\s*,\s*\d+)*)\]|\*\*([^*\n]+?)\*\*|__([^_\n]+?)__|\*([^*\s][^*\n]*?)\*|(?<![\w])_([^_\s][^_\n]*?)_(?![\w])/g

function renderInline(text: string, options: Options, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let last = 0
  let index = 0
  for (const match of text.matchAll(INLINE)) {
    const start = match.index ?? 0
    if (start > last) nodes.push(text.slice(last, start))
    const key = `${keyPrefix}-${index++}`
    const [whole, code, linkText, linkUrl, cites, bold, bold2, italic, italic2] = match
    if (code) {
      nodes.push(
        <code key={key} className="border border-line bg-raised px-1 py-px text-[0.92em]">
          {code.slice(1, -1)}
        </code>,
      )
    } else if (linkText !== undefined && linkUrl !== undefined) {
      if (SAFE_URL.test(linkUrl)) {
        nodes.push(
          <a
            key={key}
            href={linkUrl}
            target="_blank"
            rel="noreferrer"
            className="text-ink underline decoration-accent/60 underline-offset-2 hover:text-accent"
          >
            {renderInline(linkText, options, key)}
          </a>,
        )
      } else {
        nodes.push(whole)
      }
    } else if (cites) {
      for (const part of cites.split(',')) {
        const n = Number(part.trim())
        nodes.push(
          <CitationChip
            key={`${key}-${n}`}
            n={n}
            known={options.hasSource(n)}
            title={options.sourceTitle(n)}
            onCite={options.onCite}
          />,
        )
      }
    } else if (bold ?? bold2) {
      nodes.push(
        <strong key={key} className="font-semibold text-ink">
          {renderInline(bold ?? bold2, options, key)}
        </strong>,
      )
    } else if (italic ?? italic2) {
      nodes.push(
        <em key={key} className="italic">
          {renderInline(italic ?? italic2, options, key)}
        </em>,
      )
    } else {
      nodes.push(whole)
    }
    last = start + whole.length
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

/** Joins wrapped lines with a space, keeping explicit hard breaks (two trailing spaces). */
function renderLines(lines: string[], options: Options, keyPrefix: string): ReactNode[] {
  return lines.map((line, i) => (
    <Fragment key={`${keyPrefix}-l${i}`}>
      {i > 0 && (/ {2,}$/.test(lines[i - 1]) ? <br /> : ' ')}
      {renderInline(line.trim(), options, `${keyPrefix}-l${i}`)}
    </Fragment>
  ))
}

const LIST_ITEM = /^\s*([-*+]|\d+[.)])\s+(.*)$/
const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/
const FENCE = /^\s*```/
const QUOTE = /^\s*>\s?(.*)$/
const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/

function renderBlocks(source: string, options: Options): ReactNode[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let i = 0
  let key = 0

  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i++
      continue
    }
    const k = `b${key++}`

    if (FENCE.test(line)) {
      const body: string[] = []
      i++
      while (i < lines.length && !FENCE.test(lines[i])) body.push(lines[i++])
      i++ // closing fence
      blocks.push(
        <pre key={k} className="overflow-x-auto border border-line bg-raised px-3 py-2.5 text-[12px] leading-5">
          <code>{body.join('\n')}</code>
        </pre>,
      )
      continue
    }

    const heading = HEADING.exec(line)
    if (heading) {
      const level = heading[1].length
      blocks.push(
        <p
          key={k}
          role="heading"
          aria-level={Math.min(level + 2, 6)}
          className={cn('font-semibold tracking-[-0.01em] text-ink', level <= 2 ? 'text-[14px]' : 'text-[13px]')}
        >
          {renderInline(heading[2], options, k)}
        </p>,
      )
      i++
      continue
    }

    if (RULE.test(line)) {
      blocks.push(<hr key={k} className="border-line" />)
      i++
      continue
    }

    if (QUOTE.test(line)) {
      const body: string[] = []
      while (i < lines.length && QUOTE.test(lines[i])) body.push(QUOTE.exec(lines[i])![1])
      blocks.push(
        <blockquote key={k} className="border-l-2 border-accent/50 pl-3 text-muted">
          {renderLines(body, options, k)}
        </blockquote>,
      )
      continue
    }

    const first = LIST_ITEM.exec(line)
    if (first) {
      const ordered = /\d/.test(first[1])
      const items: string[][] = []
      while (i < lines.length) {
        const item = LIST_ITEM.exec(lines[i])
        if (item && /\d/.test(item[1]) === ordered) {
          items.push([item[2]])
          i++
        } else if (lines[i].trim() && /^\s{2,}/.test(lines[i]) && items.length > 0) {
          items[items.length - 1].push(lines[i]) // continuation of the previous item
          i++
        } else {
          break
        }
      }
      const ListTag = ordered ? 'ol' : 'ul'
      blocks.push(
        <ListTag key={k} className={cn('space-y-1 pl-5', ordered ? 'list-decimal' : 'list-disc', 'marker:text-muted')}>
          {items.map((item, j) => (
            <li key={`${k}-${j}`}>{renderLines(item, options, `${k}-${j}`)}</li>
          ))}
        </ListTag>,
      )
      continue
    }

    const body: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !FENCE.test(lines[i]) &&
      !HEADING.test(lines[i]) &&
      !LIST_ITEM.test(lines[i]) &&
      !QUOTE.test(lines[i])
    ) {
      body.push(lines[i++])
    }
    blocks.push(<p key={k}>{renderLines(body, options, k)}</p>)
  }

  return blocks
}

export function Markdown({
  text,
  className,
  hasSource = () => false,
  sourceTitle = () => undefined,
  onCite = () => {},
}: {
  text: string
  className?: string
  hasSource?: (n: number) => boolean
  sourceTitle?: (n: number) => string | undefined
  onCite?: (n: number) => void
}) {
  return (
    <div className={cn('space-y-3 text-[13px] leading-6 text-ink', className)}>
      {renderBlocks(text, { hasSource, sourceTitle, onCite })}
    </div>
  )
}
