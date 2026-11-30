import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus } from 'lucide-react'
import { useState } from 'react'

import { PageHeader } from '@/components/layout/PageHeader'
import { NeedsYear } from '@/components/school/NeedsYear'
import { Actions, FilterSelect, TableBody, TableControls } from '@/components/table/TableKit'
import { useTable } from '@/components/table/useTable'
import { Button } from '@/components/ui/button'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { Field, FormError, Input, Select } from '@/components/ui/field'
import { Badge, Panel, Spinner, Table, Td, Th, Toolbar, Truncate } from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { STANDARDS, useSelectedYear, useSubjects } from '@/hooks/school'
import { api } from '@/lib/api'
import { termLabel } from '@/lib/library'
import { DIFFICULTIES, EXAM_TYPES, examTypeLabel } from '@/lib/papers'
import type {
  Difficulty,
  Exam,
  ExamType,
  PatternOption,
  PortionBook,
  SetterOption,
} from '@/lib/types'
import { cn } from '@/lib/utils'

function ExamForm({ exam, onDone }: { exam: Exam | null; onDone: () => void }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const subjects = useSubjects()
  const [examType, setExamType] = useState<ExamType>(exam?.exam_type ?? 'quarterly')
  const [standard, setStandard] = useState(exam?.standard ?? 7)
  const [subjectId, setSubjectId] = useState(exam?.subject_id ?? '')
  const [date, setDate] = useState(exam?.exam_date ?? '')
  const [patternId, setPatternId] = useState(exam?.pattern_id ?? '')
  const [maxMarks, setMaxMarks] = useState(exam?.max_marks ? String(exam.max_marks) : '')
  const [difficulty, setDifficulty] = useState<Difficulty>(exam?.difficulty ?? 'medium')
  const [setterId, setSetterId] = useState(exam?.paper_setter_id ?? '')
  const [chapters, setChapters] = useState<string[]>(exam?.portion_chapter_ids ?? [])

  const [error, setError] = useState<string | null>(null)

  const forStandard = (subjects.data ?? []).filter((s) => s.standard === standard && s.is_active)
  const patterns = useQuery({
    queryKey: ['patterns', 'options'],
    queryFn: () => api<PatternOption[]>('/school/patterns/options'),
  })
  // Each included book and its share of the marks (all shares add up to 100 %).
  const [shares, setShares] = useState<Record<string, number>>(() =>
    Object.fromEntries((exam?.book_shares ?? []).map((s) => [s.textbook_id, s.percent])),
  )
  const shareTotal = Object.values(shares).reduce((sum, p) => sum + (p || 0), 0)
  const totalMarks = patterns.data?.find((p) => p.id === patternId)?.total_marks
  const books = useQuery({
    queryKey: ['portion', standard, subjectId],
    queryFn: () =>
      api<PortionBook[]>(
        `/school/exams/portion-options?standard=${standard}&subject_id=${subjectId}`,
      ),
    enabled: !!subjectId,
  })
  const setters = useQuery({
    queryKey: ['setters', standard, subjectId],
    queryFn: () =>
      api<SetterOption[]>(
        `/school/exams/setter-options?standard=${standard}&subject_id=${subjectId}`,
      ),
    enabled: !!subjectId,
  })
  const bookOf = (chapterId: string) =>
    books.data?.find((b) => b.chapters.some((c) => c.id === chapterId))?.id

  const save = useMutation({
    mutationFn: () => {
      const included = Object.keys(shares)
      const common = {
        exam_date: date || null,
        pattern_id: patternId || null,
        difficulty,
        paper_setter_id: setterId || null,
        max_marks: maxMarks ? Number(maxMarks) : null,
        book_shares: included.map((id) => ({ textbook_id: id, percent: shares[id] })),
        // only chapters of the books in the exam
        portion_chapter_ids: chapters.filter((c) => included.includes(bookOf(c) ?? '')),
      }
      return exam
        ? api(`/school/exams/${exam.id}`, { method: 'PATCH', json: common })
        : api('/school/exams', {
            method: 'POST',
            json: { ...common, exam_type: examType, standard, subject_id: subjectId },
          })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['exams'] })
      toast(exam ? 'Exam updated.' : 'Exam added.')
      onDone()
    },
    onError: (err) => setError(err.message),
  })

  return (
    <div className="space-y-5">
      <FormError message={error} />
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="Exam" htmlFor="etype">
          <Select
            id="etype"
            value={examType}
            disabled={!!exam}
            onChange={(e) => setExamType(e.target.value as ExamType)}
          >
            {EXAM_TYPES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Standard" htmlFor="estd">
          <Select
            id="estd"
            value={standard}
            disabled={!!exam}
            onChange={(e) => {
              setStandard(Number(e.target.value))
              setSubjectId('')
              setChapters([])
              setSetterId('')
            }}
          >
            {STANDARDS.map((s) => (
              <option key={s} value={s}>
                Standard {s}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Subject" htmlFor="esubj">
          <Select
            id="esubj"
            value={subjectId}
            disabled={!!exam}
            onChange={(e) => {
              setSubjectId(e.target.value)
              setChapters([])
              setSetterId('')
            }}
          >
            <option value="">Choose...</option>
            {forStandard.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Date" htmlFor="edate">
          <Input id="edate" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Pattern" htmlFor="epat" hint="Create patterns on the Patterns page.">
          <Select id="epat" value={patternId} onChange={(e) => setPatternId(e.target.value)}>
            <option value="">Choose...</option>
            {patterns.data?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.total_marks} marks)
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Maximum marks"
          htmlFor="emax"
          hint={
            patternId
              ? 'Taken from the pattern. Set this only for exams without a pattern.'
              : 'Needed to enter marks when the exam has no pattern.'
          }
        >
          <Input
            id="emax"
            type="number"
            min={1}
            max={500}
            value={maxMarks}
            disabled={!!patternId}
            placeholder={patternId ? 'From the pattern' : 'e.g. 100'}
            onChange={(e) => setMaxMarks(e.target.value)}
          />
        </Field>
        <Field
          label="Paper setter"
          htmlFor="eset"
          hint="Teachers who teach this subject in this standard."
        >
          <Select
            id="eset"
            value={setterId}
            disabled={!subjectId}
            onChange={(e) => setSetterId(e.target.value)}
          >
            <option value="">Choose...</option>
            {setters.data?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name} ({t.sections.join(', ')})
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Difficulty</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {DIFFICULTIES.map((d) => (
            <button
              key={d.value}
              type="button"
              onClick={() => setDifficulty(d.value)}
              aria-pressed={difficulty === d.value}
              className={cn(
                'rounded-md border p-3 text-left',
                difficulty === d.value ? 'border-ink bg-ink-soft' : 'border-field hover:border-ink',
              )}
            >
              <span className="block font-medium">{d.label}</span>
              <span className="mt-0.5 block text-xs text-muted">{d.text}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium">
            Portion: the books in this exam, each one's share of the marks, and its chapters
          </p>
          {Object.keys(shares).length > 0 && (
            <span
              className={`text-sm font-medium ${shareTotal === 100 ? 'text-ok' : 'text-mark'}`}
              aria-live="polite"
            >
              Total {shareTotal} %{shareTotal === 100 ? ' ✓' : ' (must be 100 %)'}
            </span>
          )}
        </div>
        {!subjectId ? (
          <p className="text-sm text-muted">Choose the subject first.</p>
        ) : books.isPending ? (
          <Spinner />
        ) : !books.data?.length ? (
          <p className="text-sm text-mark">
            No textbook for this subject and standard is in the library yet. Ask the app owner to
            add it.
          </p>
        ) : (
          <div className="max-h-72 space-y-3 overflow-y-auto rounded-md border border-line p-3">
            {books.data.map((b) => (
              <div key={b.id}>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      aria-label={`Include ${b.title} in this exam`}
                      checked={b.id in shares}
                      onChange={(e) => {
                        const ids = b.chapters.map((c) => c.id)
                        if (e.target.checked) {
                          // all its chapters ticked; untick any not in the exam
                          setShares((cur) => ({
                            ...cur,
                            [b.id]: Math.max(
                              0,
                              100 - Object.values(cur).reduce((s, p) => s + p, 0),
                            ),
                          }))
                          setChapters((cur) => [...new Set([...cur, ...ids])])
                        } else {
                          setShares((cur) => {
                            const next = { ...cur }
                            delete next[b.id]
                            return next
                          })
                          setChapters((cur) => cur.filter((x) => !ids.includes(x)))
                        }
                      }}
                    />
                    {b.title} <span className="text-xs text-muted">({termLabel(b.term)})</span>
                  </label>
                  {b.id in shares && (
                    <span className="flex items-center gap-1 text-sm">
                      <input
                        type="number"
                        min={1}
                        max={100}
                        aria-label={`${b.title}: share of marks in %`}
                        className="h-7 w-16 rounded border border-line bg-surface px-1.5 text-right"
                        value={shares[b.id]}
                        onChange={(e) =>
                          setShares((cur) => ({
                            ...cur,
                            [b.id]: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                          }))
                        }
                      />
                      %
                      {totalMarks ? (
                        <span className="text-xs text-muted">
                          ≈ {Math.round((totalMarks * shares[b.id]) / 100)} of {totalMarks} marks
                        </span>
                      ) : null}
                    </span>
                  )}
                  <button
                    type="button"
                    className="text-xs text-ink underline"
                    onClick={() => {
                      const ids = b.chapters.map((c) => c.id)
                      const all = ids.every((id) => chapters.includes(id))
                      setChapters((cur) =>
                        all ? cur.filter((x) => !ids.includes(x)) : [...new Set([...cur, ...ids])],
                      )
                    }}
                  >
                    Select all / none
                  </button>
                </div>
                {(b.id in shares ? b.chapters : []).map((c) => (
                  <label
                    key={c.id}
                    className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-ink-soft"
                  >
                    <input
                      type="checkbox"
                      checked={chapters.includes(c.id)}
                      onChange={(e) =>
                        setChapters((cur) =>
                          e.target.checked ? [...cur, c.id] : cur.filter((x) => x !== c.id),
                        )
                      }
                    />
                    <span className="min-w-0 truncate" title={c.title}>
                      Chapter {c.number}: {c.title}
                    </span>
                    {c.has_book_back ? (
                      <Badge tone="ink">Book back</Badge>
                    ) : (
                      <Badge>No exercises found</Badge>
                    )}
                  </label>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2 border-t border-line pt-3">
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button
          onClick={() => save.mutate()}
          disabled={
            !subjectId || save.isPending || !Object.keys(shares).length || shareTotal !== 100
          }
          title={shareTotal !== 100 ? "The books' shares must add up to 100 %" : undefined}
        >
          Save exam
        </Button>
      </div>
    </div>
  )
}

export function ExamsPage() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const { years, year } = useSelectedYear()
  const table = useTable<Exam>(
    ['exams', year?.id],
    `/school/exams?academic_year_id=${year?.id}`,
    { exam_type: '', standard: '' },
    !!year,
  )
  const [editing, setEditing] = useState<{ exam: Exam | null; key: number } | null>(null)
  const [deleting, setDeleting] = useState<Exam | null>(null)
  const remove = useMutation({
    mutationFn: (e: Exam) => api(`/school/exams/${e.id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['exams'] })
      setDeleting(null)
      toast('Exam removed.')
    },
    onError: (err) => toast(err.message, 'error'),
  })

  if (years.isPending) return <Spinner />
  if (!year)
    return (
      <>
        <PageHeader title="Exams" />
        <NeedsYear />
      </>
    )

  return (
    <>
      <PageHeader title="Exams">
        Plan each exam for {year.name}: its pattern, portion, difficulty and the teacher who
        prepares the paper.
      </PageHeader>
      <Toolbar>
        <Button onClick={() => setEditing({ exam: null, key: Date.now() })}>
          <Plus size={16} aria-hidden /> Add exam
        </Button>
      </Toolbar>
      <Panel>
        <TableControls
          search={table.search}
          onSearch={table.setSearch}
          placeholder="Search by subject"
        >
          <FilterSelect
            label="Exam"
            value={table.filters.exam_type}
            onChange={(v) => table.setFilter('exam_type', v)}
            options={[['', 'All exams'], ...EXAM_TYPES]}
          />
          <FilterSelect
            label="Standard"
            value={table.filters.standard}
            onChange={(v) => table.setFilter('standard', v)}
            options={[
              ['', 'All standards'],
              ...STANDARDS.map((s): [string, string] => [String(s), `Standard ${s}`]),
            ]}
          />
        </TableControls>
        <TableBody
          query={table.query}
          onPage={table.setPage}
          isFiltered={table.isFiltered}
          emptyTitle="No exams yet"
          emptyText="Add the quarterly exams first: standard, subject, pattern and portion."
        >
          {(items) => (
            <Table>
              <thead>
                <tr>
                  <Th className="w-32">Exam</Th>
                  <Th>Subject</Th>
                  <Th className="w-28">Date</Th>
                  <Th className="w-44">Pattern</Th>
                  <Th className="w-32">Difficulty</Th>
                  <Th className="w-40">Paper setter</Th>
                  <Th className="w-28 text-center">Chapters</Th>
                  <Th className="w-40 text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((e) => (
                  <tr key={e.id}>
                    <Td className="font-medium">{examTypeLabel(e.exam_type)}</Td>
                    <Td>
                      Std {e.standard} {e.subject_name}
                    </Td>
                    <Td className="text-muted">
                      {e.exam_date
                        ? new Date(e.exam_date).toLocaleDateString('en-IN', { dateStyle: 'medium' })
                        : '-'}
                    </Td>
                    <Td className="max-w-44">
                      {e.pattern_name ? (
                        <Truncate text={e.pattern_name} />
                      ) : (
                        <Badge tone="mark">Not set</Badge>
                      )}
                    </Td>
                    <Td>
                      <Badge tone="ink">
                        {DIFFICULTIES.find((d) => d.value === e.difficulty)?.label} (
                        {e.book_back_percent}%)
                      </Badge>
                    </Td>
                    <Td className="max-w-40">
                      {e.paper_setter_name ? (
                        <Truncate text={e.paper_setter_name} />
                      ) : (
                        <Badge tone="mark">Not set</Badge>
                      )}
                    </Td>
                    <Td className="text-center">
                      {e.portion_chapter_ids.length || <Badge tone="mark">0</Badge>}
                    </Td>
                    <Td>
                      <Actions>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditing({ exam: e, key: Date.now() })}
                        >
                          <Pencil size={14} aria-hidden /> Edit
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleting(e)}>
                          Remove
                        </Button>
                      </Actions>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </TableBody>
      </Panel>
      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.exam ? 'Edit exam' : 'Add exam'}
        wide
      >
        {editing && (
          <ExamForm key={editing.key} exam={editing.exam} onDone={() => setEditing(null)} />
        )}
      </Dialog>
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Remove this exam?"
        message="Its question paper, if one was prepared, is removed too."
        confirmLabel="Remove exam"
        danger
        busy={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </>
  )
}
