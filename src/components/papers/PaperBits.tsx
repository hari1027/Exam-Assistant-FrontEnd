import { Download } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { downloadFile } from '@/lib/api'
import { DIFFICULTIES, PAPER_STATUS } from '@/lib/papers'
import type { Paper } from '@/lib/types'

export function StatusBadge({ status }: { status: keyof typeof PAPER_STATUS }) {
  const s = PAPER_STATUS[status]
  return <Badge tone={s.tone}>{s.label}</Badge>
}

/** Difficulty, and how close the book back share is to its target. */
export function MixSummary({ paper }: { paper: Paper }) {
  const label = DIFFICULTIES.find((d) => d.value === paper.difficulty)?.label
  return (
    <span className="text-sm text-muted">
      {label}: aim {paper.book_back_target}% book back, now{' '}
      <span
        className={
          Math.abs(paper.book_back_actual - paper.book_back_target) <= 10 ? 'text-ok' : 'text-mark'
        }
      >
        {paper.book_back_actual}%
      </span>
    </span>
  )
}

export function Downloads({ paper }: { paper: Paper }) {
  const toast = useToast()
  if (!paper.can_download) return null
  const get = (format: 'pdf' | 'docx', key: boolean) =>
    downloadFile(
      `/school/papers/${paper.id}/download?format=${format}&answer_key=${key}`,
      {},
      `paper.${format}`,
    ).catch((err: Error) => toast(err.message, 'error'))
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" onClick={() => get('pdf', false)}>
        <Download size={14} aria-hidden /> Paper (PDF)
      </Button>
      <Button size="sm" variant="secondary" onClick={() => get('docx', false)}>
        <Download size={14} aria-hidden /> Paper (Word)
      </Button>
      <Button size="sm" variant="secondary" onClick={() => get('pdf', true)}>
        <Download size={14} aria-hidden /> Answer key (PDF)
      </Button>
      <Button size="sm" variant="secondary" onClick={() => get('docx', true)}>
        <Download size={14} aria-hidden /> Answer key (Word)
      </Button>
    </div>
  )
}

/** The marks total, then what must be fixed and what is worth checking. */
export function Issues({ paper }: { paper: Paper }) {
  const errors = paper.issues.filter((i) => i.level === 'error')
  const warnings = paper.issues.filter((i) => i.level === 'warning')
  const marksOk = paper.marks_actual === paper.total_marks
  return (
    <div className="space-y-2 text-sm">
      <p className={marksOk ? 'font-medium text-ok' : 'font-medium text-mark'}>
        Marks: {paper.marks_actual} of {paper.total_marks}{' '}
        {marksOk ? '✓' : '(must match exactly to submit)'}
      </p>
      {!paper.issues.length && <p className="text-ok">All checks pass.</p>}
      {errors.length > 0 && (
        <div>
          <p className="font-medium text-mark">Must fix before submitting ({errors.length})</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-mark">
            {errors.slice(0, 10).map((i, k) => (
              <li key={k}>{i.message}</li>
            ))}
          </ul>
        </div>
      )}
      {warnings.length > 0 && (
        <div>
          <p className="font-medium text-text">Worth checking ({warnings.length})</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted">
            {warnings.slice(0, 8).map((i, k) => (
              <li key={k}>{i.message}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
