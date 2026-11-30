import { Fragment, type ReactNode } from 'react'

import { cn } from '@/lib/utils'

/**
 * Renders an AI answer: paragraphs, "-" bullet lists, "1." numbered lists,
 * "##" headings, **bold**, and citation markers like [2] as clickable buttons.
 * It builds React elements (never raw HTML), so an answer can't inject code.
 */
export function Answer({
  text,
  cited,
  onCite,
  active,
}: {
  text: string
  cited: Set<number>
  onCite: (n: number) => void
  active: number | null
}) {
  const inline = (line: string, key: string): ReactNode[] =>
    line.split(/(\*\*[^*]+\*\*|\[\d+\])/g).map((part, i) => {
      const id = `${key}-${i}`
      const bold = /^\*\*([^*]+)\*\*$/.exec(part)
      if (bold) return <strong key={id}>{bold[1]}</strong>
      const cite = /^\[(\d+)\]$/.exec(part)
      if (cite) {
        const n = Number(cite[1])
        if (!cited.has(n)) return null // a number the AI wasn't given: hide it
        return (
          <button
            key={id}
            onClick={() => onCite(n)}
            title={`Show source ${n}`}
            className={cn(
              'mx-0.5 inline-flex h-5 min-w-5 -translate-y-1 items-center justify-center rounded px-1 align-middle text-[11px] font-semibold',
              active === n
                ? 'bg-ink text-white dark:text-paper'
                : 'bg-ink-soft text-ink hover:bg-ink hover:text-white',
            )}
          >
            {n}
          </button>
        )
      }
      return <Fragment key={id}>{part}</Fragment>
    })

  const blocks = text.replace(/\r/g, '').split(/\n\s*\n/)
  return (
    <div className="space-y-3 leading-relaxed">
      {blocks.map((block, b) => {
        const lines = block.split('\n').filter((l) => l.trim())
        if (!lines.length) return null
        const heading = /^#{1,4}\s+(.*)$/.exec(lines[0])
        if (heading && lines.length === 1) {
          return (
            <h3 key={b} className="font-semibold text-text">
              {inline(heading[1], `h${b}`)}
            </h3>
          )
        }
        if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
          return (
            <ul key={b} className="list-disc space-y-1 pl-5">
              {lines.map((l, i) => (
                <li key={i}>{inline(l.replace(/^\s*[-*•]\s+/, ''), `u${b}-${i}`)}</li>
              ))}
            </ul>
          )
        }
        if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
          return (
            <ol key={b} className="list-decimal space-y-1 pl-5">
              {lines.map((l, i) => (
                <li key={i}>{inline(l.replace(/^\s*\d+[.)]\s+/, ''), `o${b}-${i}`)}</li>
              ))}
            </ol>
          )
        }
        return (
          <p key={b}>
            {lines.map((l, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {inline(l.replace(/^#{1,4}\s+/, ''), `p${b}-${i}`)}
              </Fragment>
            ))}
          </p>
        )
      })}
    </div>
  )
}
