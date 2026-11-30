import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Download, Save, Trash2, Upload } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { FilePicker } from '@/components/ui/file-picker'
import { Badge, ErrorNote, Panel, Spinner, Table, Td, Th } from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { api, downloadFile } from '@/lib/api'
import {
  ABSENT_WORDS,
  type Draft,
  type MarkSheet,
  type UploadResult,
  formatMark,
  readMark,
} from '@/lib/marks'

/** One class's marks for one exam: editable by the subject's teacher, read-only otherwise. */
export function MarkSheetPage({ base }: { base: string }) {
  const { examId = '', sectionId = '' } = useParams()
  const toast = useToast()
  const queryClient = useQueryClient()
  const key = ['marks', 'sheet', examId, sectionId]
  const sheet = useQuery({
    queryKey: key,
    queryFn: () => api<MarkSheet>(`/school/exams/${examId}/marks?section_id=${sectionId}`),
  })
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [uploadOpen, setUploadOpen] = useState(false)
  const [clearAllOpen, setClearAllOpen] = useState(false)
  const inputs = useRef<(HTMLInputElement | null)[]>([])

  // What is saved, per student, in the same form as a draft.
  const saved = useMemo(() => {
    const out: Record<string, Draft> = {}
    for (const r of sheet.data?.rows ?? []) {
      out[r.student_id] = { text: r.absent ? '' : formatMark(r.marks), absent: r.absent }
    }
    return out
  }, [sheet.data])

  // Start from what is saved whenever the sheet is (re)loaded (reset during render,
  // React's way of updating state from changed data without an extra effect).
  const [loadedFrom, setLoadedFrom] = useState<Record<string, Draft> | null>(null)
  if (loadedFrom !== saved) {
    setLoadedFrom(saved)
    setDrafts(saved)
  }

  const max = sheet.data?.max_marks ?? 0
  const canEdit = sheet.data?.can_edit ?? false
  const changed = Object.keys(drafts).filter(
    (id) =>
      drafts[id].text.trim() !== saved[id]?.text.trim() || drafts[id].absent !== saved[id]?.absent,
  )
  const errors = Object.fromEntries(
    Object.entries(drafts)
      .map(([id, d]) => [id, d.absent ? undefined : readMark(d.text, max).error] as const)
      .filter(([, e]) => e),
  )
  const hasErrors = changed.some((id) => errors[id])

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!changed.length) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [changed.length])

  const refresh = (data: MarkSheet) => queryClient.setQueryData(key, data)
  const save = useMutation({
    mutationFn: () =>
      api<MarkSheet>(`/school/exams/${examId}/marks`, {
        method: 'PUT',
        json: {
          section_id: sectionId,
          entries: changed.map((id) => ({
            student_id: id,
            absent: drafts[id].absent,
            marks: drafts[id].absent ? null : readMark(drafts[id].text, max).value,
          })),
        },
      }),
    onSuccess: (data) => {
      refresh(data)
      queryClient.invalidateQueries({ queryKey: ['marks', 'exams'] })
      toast(`Saved ${changed.length} student${changed.length === 1 ? '' : 's'}.`)
    },
    onError: (err) => toast(err.message, 'error'),
  })
  const clear = useMutation({
    mutationFn: (studentId?: string) =>
      api<MarkSheet>(
        `/school/exams/${examId}/marks?section_id=${sectionId}` +
          (studentId ? `&student_id=${studentId}` : ''),
        { method: 'DELETE' },
      ),
    onSuccess: (data) => {
      refresh(data)
      queryClient.invalidateQueries({ queryKey: ['marks', 'exams'] })
      toast('Cleared.')
    },
    onError: (err) => toast(err.message, 'error'),
  })

  const setDraft = (id: string, change: Partial<Draft>) =>
    setDrafts((cur) => {
      const next = { ...cur[id], ...change }
      // Typing "AB" in the marks box means Absent.
      if (change.text !== undefined && ABSENT_WORDS.includes(change.text.trim().toLowerCase())) {
        next.absent = true
        next.text = ''
      }
      return { ...cur, [id]: next }
    })

  if (sheet.isPending) return <Spinner />
  if (sheet.isError) return <ErrorNote error={sheet.error} />
  const s = sheet.data

  // The class summary, from what is on screen.
  const marksOnly = s.rows
    .filter((r) => !drafts[r.student_id]?.absent)
    .map((r) => readMark(drafts[r.student_id]?.text ?? '', max).value)
    .filter((v): v is number => v !== null)
  const absentCount = s.rows.filter((r) => drafts[r.student_id]?.absent).length
  const passMark = (max * s.pass_percent) / 100
  const passed = marksOnly.filter((v) => v >= passMark).length
  const average = marksOnly.length ? marksOnly.reduce((a, b) => a + b, 0) / marksOnly.length : 0

  return (
    <div>
      <Link
        to={base}
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-text"
      >
        <ArrowLeft size={14} aria-hidden /> {base.startsWith('/school') ? 'Marks' : 'Enter marks'}
      </Link>
      <PageHeader title={`${s.title} · Class ${s.section_label}`}>
        <span className="text-sm text-muted">
          Out of {s.max_marks} · pass mark {s.pass_percent} % ({formatMark(passMark)})
        </span>
      </PageHeader>

      <Panel className="mb-3 flex flex-wrap items-center gap-x-6 gap-y-2 p-3 text-sm">
        <span>
          <b>{marksOnly.length + absentCount}</b> of {s.rows.length} entered
        </span>
        <span>
          <b>{absentCount}</b> absent
        </span>
        <span>
          Average <b>{marksOnly.length ? formatMark(Math.round(average * 10) / 10) : '-'}</b>
        </span>
        <span>
          Highest <b>{marksOnly.length ? formatMark(Math.max(...marksOnly)) : '-'}</b>
        </span>
        <span>
          Passed{' '}
          <b>
            {passed} of {marksOnly.length}
          </b>
        </span>
        {!canEdit && <Badge>View only: entered by the subject teacher</Badge>}
      </Panel>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        {canEdit && (
          <Button
            onClick={() => save.mutate()}
            disabled={!changed.length || hasErrors || save.isPending}
            title={hasErrors ? 'Fix the marks shown in red first' : undefined}
          >
            <Save size={15} aria-hidden />
            {changed.length
              ? `Save ${changed.length} change${changed.length === 1 ? '' : 's'}`
              : 'Saved'}
          </Button>
        )}
        <Button
          variant="secondary"
          onClick={() =>
            downloadFile(
              `/school/exams/${examId}/marks/excel?section_id=${sectionId}`,
              {},
              `marks-${s.section_label}.xlsx`,
            )
          }
        >
          <Download size={15} aria-hidden /> Download Excel
        </Button>
        {canEdit && (
          <>
            <Button variant="secondary" onClick={() => setUploadOpen(true)}>
              <Upload size={15} aria-hidden /> Upload Excel
            </Button>
            <Button variant="ghost" onClick={() => setClearAllOpen(true)}>
              <Trash2 size={15} aria-hidden /> Clear all
            </Button>
          </>
        )}
        {changed.length > 0 && (
          <span className="text-sm text-mark" aria-live="polite">
            {changed.length} unsaved change{changed.length === 1 ? '' : 's'}
          </span>
        )}
      </div>

      <Panel>
        <Table>
          <thead>
            <tr>
              <Th className="w-20">Roll</Th>
              <Th>Student</Th>
              <Th className="w-32">Marks</Th>
              <Th className="w-24">Absent</Th>
              <Th className="w-20">%</Th>
              <Th className="w-24">Result</Th>
              {canEdit && <Th className="w-12" />}
            </tr>
          </thead>
          <tbody>
            {s.rows.map((r, i) => {
              const d = drafts[r.student_id] ?? { text: '', absent: false }
              const { value } = readMark(d.text, max)
              const error = errors[r.student_id]
              const isChanged = changed.includes(r.student_id)
              const percent = value !== null && !d.absent ? Math.round((value / max) * 100) : null
              return (
                <tr key={r.student_id} className={isChanged ? 'bg-ink-soft/40' : undefined}>
                  <Td>{r.roll_number}</Td>
                  <Td>
                    {r.full_name}
                    {r.entered_by_name && !isChanged && (
                      <span className="block text-xs text-muted">by {r.entered_by_name}</span>
                    )}
                  </Td>
                  <Td>
                    {canEdit ? (
                      <>
                        <input
                          ref={(el) => {
                            inputs.current[i] = el
                          }}
                          inputMode="decimal"
                          aria-label={`Marks for roll ${r.roll_number}, ${r.full_name}`}
                          aria-invalid={!!error}
                          disabled={d.absent}
                          placeholder={d.absent ? 'AB' : `0-${max}`}
                          value={d.absent ? '' : d.text}
                          onChange={(e) => setDraft(r.student_id, { text: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === 'ArrowDown') {
                              e.preventDefault()
                              inputs.current[i + 1]?.focus()
                            } else if (e.key === 'ArrowUp') {
                              e.preventDefault()
                              inputs.current[i - 1]?.focus()
                            }
                          }}
                          className={`h-8 w-24 rounded border bg-surface px-2 text-right ${
                            error ? 'border-mark' : 'border-field'
                          } disabled:opacity-60`}
                        />
                        {error && <span className="block text-xs text-mark">{error}</span>}
                      </>
                    ) : d.absent ? (
                      'AB'
                    ) : (
                      d.text || '-'
                    )}
                  </Td>
                  <Td>
                    {canEdit ? (
                      <input
                        type="checkbox"
                        aria-label={`Roll ${r.roll_number} absent`}
                        checked={d.absent}
                        onChange={(e) =>
                          setDraft(r.student_id, { absent: e.target.checked, text: '' })
                        }
                      />
                    ) : d.absent ? (
                      'Yes'
                    ) : (
                      ''
                    )}
                  </Td>
                  <Td>{percent !== null ? `${percent} %` : ''}</Td>
                  <Td>
                    {d.absent ? (
                      <Badge>Absent</Badge>
                    ) : value === null ? (
                      ''
                    ) : value >= passMark ? (
                      <Badge tone="ok">Pass</Badge>
                    ) : (
                      <Badge tone="mark">Fail</Badge>
                    )}
                  </Td>
                  {canEdit && (
                    <Td>
                      {(saved[r.student_id]?.text || saved[r.student_id]?.absent) && (
                        <button
                          type="button"
                          aria-label={`Clear the mark for roll ${r.roll_number}`}
                          title="Clear this student's mark"
                          className="rounded p-1 text-muted hover:bg-ink-soft hover:text-mark"
                          onClick={() => clear.mutate(r.student_id)}
                        >
                          <Trash2 size={14} aria-hidden />
                        </button>
                      )}
                    </Td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </Table>
      </Panel>
      {canEdit && (
        <p className="mt-2 text-xs text-muted">
          Type a mark (half marks like 42.5 are fine) or AB for Absent. Enter moves to the next
          student. Only changed students are saved.
        </p>
      )}

      <UploadDialog
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        examId={examId}
        sectionId={sectionId}
        onDone={() => queryClient.invalidateQueries({ queryKey: ['marks'] })}
      />
      <ConfirmDialog
        open={clearAllOpen}
        title={`Clear all marks for Class ${s.section_label}?`}
        message="Every student's mark and Absent for this exam will be removed. This can't be undone."
        confirmLabel="Clear all"
        onConfirm={() => {
          clear.mutate(undefined)
          setClearAllOpen(false)
        }}
        onClose={() => setClearAllOpen(false)}
      />
    </div>
  )
}

function UploadDialog({
  open,
  onClose,
  examId,
  sectionId,
  onDone,
}: {
  open: boolean
  onClose: () => void
  examId: string
  sectionId: string
  onDone: () => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<UploadResult | null>(null)
  const toast = useToast()
  const upload = useMutation({
    mutationFn: () => {
      const form = new FormData()
      form.append('file', file as File)
      return api<UploadResult>(`/school/exams/${examId}/marks/excel?section_id=${sectionId}`, {
        method: 'POST',
        form,
      })
    },
    onSuccess: (r) => {
      setResult(r)
      onDone()
      if (!r.errors.length) toast(`Saved ${r.saved} student${r.saved === 1 ? '' : 's'}.`)
    },
    onError: (err) => toast(err.message, 'error'),
  })
  const close = () => {
    setFile(null)
    setResult(null)
    onClose()
  }
  return (
    <Dialog open={open} onClose={close} title="Upload marks from Excel">
      {result ? (
        <div className="space-y-3 text-sm">
          <p>
            Saved <b>{result.saved}</b> student{result.saved === 1 ? '' : 's'}.
          </p>
          {result.errors.length > 0 && (
            <div>
              <p className="font-medium text-mark">
                {result.errors.length} row{result.errors.length === 1 ? '' : 's'} not saved:
              </p>
              <ul className="mt-1 max-h-48 list-disc overflow-auto pl-5">
                {result.errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
              <p className="mt-2 text-muted">
                Correct these rows in the sheet and upload it again.
              </p>
            </div>
          )}
          <div className="flex justify-end">
            <Button onClick={close}>Done</Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted">
            Use the sheet from "Download Excel". Fill the Marks column with numbers or AB for
            Absent. Empty cells keep the student's current mark.
          </p>
          <FilePicker
            file={file}
            onChange={setFile}
            accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
            hint="Excel (.xlsx) or CSV, one class"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button onClick={() => upload.mutate()} disabled={!file || upload.isPending}>
              <Upload size={15} aria-hidden /> Upload
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  )
}
