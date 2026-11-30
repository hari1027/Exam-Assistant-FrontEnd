import type { ReactNode } from 'react'

import { examTypeLabel } from '@/lib/papers'
import type { Paper, PaperPart, PaperQuestion } from '@/lib/types'
import { cn } from '@/lib/utils'

const LETTERS = 'abcdefgh'
const optionLabel = (style: string, i: number) =>
  style === 'அ)'
    ? `${'அஆஇஈஉஊ'[i] ?? LETTERS[i]})`
    : style === 'a.'
      ? `${LETTERS[i]}.`
      : style === 'a)'
        ? `${LETTERS[i]})`
        : `(${LETTERS[i]})`
const heading = (label: string, title: string) =>
  label.toLowerCase().startsWith('part') ? `${label} - ${title}` : `${label}. ${title}`

function duration(minutes: number) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return [h ? `${h} hour${h === 1 ? '' : 's'}` : '', m ? `${m} minutes` : '']
    .filter(Boolean)
    .join(' ')
}

/** A choice note, unless the printed heading already says it ("any three", "either"). */
function choiceNote(part: PaperPart) {
  if (/\bany\b|\beither\b/i.test(part.title)) return ''
  if (part.choice === 'any') return `Answer any ${part.to_answer} questions.`
  if (part.choice === 'either_or') return 'Answer all, choosing (a) or (b) in each.'
  return ''
}

function QuestionBlock({
  q,
  part,
  showAnswers,
  flagged,
  actions,
}: {
  q: PaperQuestion
  part: PaperPart
  showAnswers: boolean
  flagged: boolean
  actions?: ReactNode
}) {
  return (
    <div
      className={cn('group rounded-md px-3 py-2', flagged ? 'bg-mark-soft' : 'hover:bg-ink-soft')}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="leading-relaxed">
            <span className="font-semibold">
              {q.display_number}.{q.variant ? ` (${q.variant})` : ''}
            </span>{' '}
            <QuestionText text={q.text} />
          </p>
          {q.question_type === 'mcq' && q.options.length > 0 && (
            <p className="mt-1 flex flex-wrap gap-x-6 gap-y-1 pl-5 text-sm">
              {q.options
                .filter((o) => o.trim())
                .map((o, i) => (
                  <span key={i}>
                    {optionLabel(part.option_style, i)} {o}
                  </span>
                ))}
            </p>
          )}
          {q.question_type === 'match' && (
            <p className="mt-1 pl-5 text-sm text-muted">Matches: {q.answer}</p>
          )}
          {showAnswers && (
            <div className="mt-2 rounded border-l-2 border-ok bg-surface px-3 py-1.5 text-sm">
              <span className="font-medium text-ok">Answer:</span>{' '}
              {answerWithLetter(q, part.option_style) || '-'}
              {q.marking_points.length > 0 && (
                <ul className="mt-1 list-disc pl-5 text-muted">
                  {q.marking_points.map((p, i) => (
                    <li key={i}>
                      {p.point} ({p.marks})
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        {actions && <div className="shrink-0">{actions}</div>}
      </div>
    </div>
  )
}

/** The paper laid out like the school's printed paper. */
export function PaperView({
  paper,
  showAnswers,
  actions,
}: {
  paper: Paper
  showAnswers: boolean
  actions?: (q: PaperQuestion) => ReactNode
}) {
  const flagged = new Set(paper.issues.map((i) => i.question_id).filter(Boolean))
  const perPart = paper.numbering === 'per_part'
  // The first question number of each part, when numbering runs through the paper.
  const firstNumbers = paper.parts.map(
    (_, p) => 1 + paper.parts.slice(0, p).reduce((n, x) => n + x.printed, 0),
  )
  return (
    <div className="space-y-6">
      <div className="border-b-2 border-text pb-3 text-center">
        <p className="text-lg font-semibold">
          {paper.exam_title || `${examTypeLabel(paper.exam_type)} Examination`}
        </p>
        <p>
          Standard {paper.standard}, {paper.subject_name}
        </p>
        <div className="mt-2 flex justify-between text-sm">
          <span>Time: {duration(paper.duration_minutes)}</span>
          <span>Marks: {paper.total_marks}</span>
        </div>
        {paper.instructions && (
          <p className="mt-2 text-left text-sm italic">{paper.instructions}</p>
        )}
      </div>
      {paper.parts.map((part, p) => {
        const bySlot = new Map<number, PaperQuestion[]>()
        part.questions.forEach((q) => bySlot.set(q.slot, [...(bySlot.get(q.slot) ?? []), q]))
        const newSection = part.section && part.section !== paper.parts[p - 1]?.section
        return (
          <section key={p}>
            {newSection && (
              <p className="mb-3 text-center font-semibold tracking-wide uppercase">
                {part.section}
              </p>
            )}
            <div className="flex items-baseline justify-between gap-3 border-b border-line pb-1">
              <h3 className="font-semibold">{heading(part.label, part.title)}</h3>
              <span className="shrink-0 text-sm font-medium">
                {part.marks_text || `${part.to_answer} x ${part.marks_each} = ${part.marks}`}
              </span>
            </div>
            {choiceNote(part) && (
              <p className="mt-1 text-sm text-muted italic">{choiceNote(part)}</p>
            )}
            {part.passage && (
              <p className="mt-2 rounded-md bg-ink-soft px-4 py-3 text-sm leading-relaxed">
                {part.passage}
              </p>
            )}
            <div className="mt-2 space-y-1">
              {Array.from({ length: part.printed }, (_, i) => i + 1).map((slot) => {
                const here = bySlot.get(slot) ?? []
                const expected = part.choice === 'either_or' ? ['a', 'b'] : ['']
                return expected.map((variant, k) => {
                  const q = here.find((x) => x.variant === variant)
                  const shown = perPart ? slot : firstNumbers[p] + slot - 1
                  return (
                    <div key={`${slot}${variant}`}>
                      {k > 0 && <p className="py-1 text-center text-sm font-semibold">(OR)</p>}
                      {q ? (
                        <QuestionBlock
                          q={q}
                          part={part}
                          showAnswers={showAnswers}
                          flagged={flagged.has(q.id)}
                          actions={actions?.(q)}
                        />
                      ) : (
                        <p className="rounded-md border border-dashed border-mark px-3 py-2 text-sm text-mark">
                          {shown}.{variant ? ` (${variant})` : ''} Empty: use "Fill missing
                          questions" or ask in the chat.
                        </p>
                      )}
                    </div>
                  )
                })
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}

/** A question's text with its line breaks, and "| a | b |" rows shown as a table. */
function QuestionText({ text }: { text: string }) {
  const lines = text.split('\n').filter((l) => l.trim())
  if (lines.length <= 1) return <>{text}</>
  const blocks: { table?: string[][]; line?: string }[] = []
  for (const raw of lines) {
    const line = raw.trim()
    const cells = line
      .replace(/^\||\|$/g, '')
      .split('|')
      .map((c) => c.trim())
    if (line.includes('|') && cells.filter(Boolean).length >= 2) {
      if (cells.every((c) => /^:?-{2,}:?$/.test(c) || !c)) continue
      const last = blocks[blocks.length - 1]
      if (last?.table) last.table.push(cells)
      else blocks.push({ table: [cells] })
    } else blocks.push({ line })
  }
  return (
    <>
      {blocks.map((b, i) =>
        b.table ? (
          <span key={i} className="my-1 block overflow-x-auto">
            <table className="border-collapse text-sm">
              <tbody>
                {b.table.map((row, r) => (
                  <tr key={r}>
                    {row.map((c, k) => (
                      <td key={k} className="border border-line px-2 py-0.5">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </span>
        ) : (
          <span key={i} className={i === 0 ? '' : 'block pl-5'}>
            {b.line}
          </span>
        ),
      )}
    </>
  )
}

/** An MCQ answer with its letter, as the printed key shows it: "(c) 72°". */
function answerWithLetter(
  q: { question_type: string; options: string[]; answer: string },
  style: string,
): string {
  if (q.question_type === 'mcq') {
    const i = q.options.findIndex((o) => o.trim().toLowerCase() === q.answer.trim().toLowerCase())
    if (i >= 0) return `${optionLabel(style, i)} ${q.answer}`
  }
  return q.answer
}
