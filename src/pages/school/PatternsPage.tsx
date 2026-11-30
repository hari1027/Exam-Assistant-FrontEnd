import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, Upload } from 'lucide-react'
import { Fragment, useRef, useState } from 'react'

import { PageHeader } from '@/components/layout/PageHeader'
import { Actions, TableBody, TableControls } from '@/components/table/TableKit'
import { useTable } from '@/components/table/useTable'
import { Button } from '@/components/ui/button'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { Field, FormError, Input, Select } from '@/components/ui/field'
import { FilePicker } from '@/components/ui/file-picker'
import { Badge, Panel, Table, Td, Th, Toolbar, Truncate } from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { CHOICES, QUESTION_TYPES, parseMarksList, partMarks, patternProblems } from '@/lib/papers'
import type { Pattern, PatternBody, PatternDraft, PatternPart } from '@/lib/types'
import { cn } from '@/lib/utils'

const blankPart = (): PatternPart => ({
  label: '',
  section: '',
  options: 4,
  example: '',
  layout: 'list',
  option_style: '(a)',
  title: 'Choose the correct answer',
  question_type: 'mcq',
  marks_each: 1,
  printed: 10,
  to_answer: 10,
  choice: 'all',
  compulsory: [],
  instructions: '',
})

function NumberInput({
  value,
  onChange,
  label,
  min = 1,
}: {
  value: number
  onChange: (n: number) => void
  label: string
  min?: number
}) {
  return (
    <Input
      aria-label={label}
      inputMode="numeric"
      className="h-9 w-16 px-2 text-center"
      value={value}
      onChange={(e) => onChange(Math.max(min, Number(e.target.value.replace(/\D/g, '')) || min))}
    />
  )
}

function Builder({
  initial,
  patternId,
  onDone,
}: {
  initial: PatternBody
  patternId: string | null
  onDone: () => void
}) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [p, setP] = useState<PatternBody>(initial)
  const [error, setError] = useState<string | null>(null)
  const problems = patternProblems(p.parts, p.total_marks)
  const sum = p.parts.reduce((n, x) => n + partMarks(x), 0)

  const setPart = (i: number, change: Partial<PatternPart>) =>
    setP((cur) => {
      const parts = cur.parts.map((x, k) => {
        if (k !== i) return x
        const next = { ...x, ...change }
        if (next.choice !== 'any') next.to_answer = next.printed // all / either-or: every slot is answered
        return next
      })
      return { ...cur, parts }
    })
  const move = (i: number, by: number) =>
    setP((cur) => {
      const parts = [...cur.parts]
      const [x] = parts.splice(i, 1)
      parts.splice(i + by, 0, x)
      return { ...cur, parts }
    })

  const save = useMutation({
    mutationFn: () =>
      patternId
        ? api(`/school/patterns/${patternId}`, { method: 'PUT', json: p })
        : api('/school/patterns', { method: 'POST', json: p }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['patterns'] })
      toast('Pattern saved.')
      onDone()
    },
    onError: (err) => setError(err.message),
  })

  return (
    <div className="space-y-4">
      <FormError message={error} />
      <div className="grid gap-3 sm:grid-cols-[1fr_8rem_8rem]">
        <Field label="Pattern name" htmlFor="pname">
          <Input id="pname" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
        </Field>
        <Field label="Total marks" htmlFor="ptotal">
          <Input
            id="ptotal"
            inputMode="numeric"
            value={p.total_marks}
            onChange={(e) =>
              setP({ ...p, total_marks: Number(e.target.value.replace(/\D/g, '')) || 0 })
            }
          />
        </Field>
        <Field label="Minutes" htmlFor="pmin">
          <Input
            id="pmin"
            inputMode="numeric"
            value={p.duration_minutes}
            onChange={(e) =>
              setP({ ...p, duration_minutes: Number(e.target.value.replace(/\D/g, '')) || 0 })
            }
          />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_16rem]">
        <Field
          label="Exam title as printed"
          htmlFor="ptitle"
          hint="e.g. FIRST TERM - SUMMATIVE EXAM. Empty: from the exam type."
        >
          <Input
            id="ptitle"
            value={p.exam_title}
            onChange={(e) => setP({ ...p, exam_title: e.target.value })}
          />
        </Field>
        <Field label="Question numbers" htmlFor="pnum">
          <Select
            id="pnum"
            value={p.numbering}
            onChange={(e) => setP({ ...p, numbering: e.target.value as PatternBody['numbering'] })}
          >
            <option value="continuous">1, 2, 3... through the paper</option>
            <option value="per_part">Start again at 1 in each part</option>
          </Select>
        </Field>
      </div>
      <Field label="Instructions printed at the top" htmlFor="pinst">
        <Input
          id="pinst"
          value={p.instructions}
          onChange={(e) => setP({ ...p, instructions: e.target.value })}
        />
      </Field>

      <div className="overflow-x-auto rounded-md border border-line">
        <table className="w-full min-w-[68rem] border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="border-b border-line px-2 py-2">No.</th>
              <th className="border-b border-line px-2 py-2">Section</th>
              <th className="border-b border-line px-2 py-2">Heading</th>
              <th className="border-b border-line px-2 py-2">Type</th>
              <th className="border-b border-line px-2 py-2">Options</th>
              <th className="border-b border-line px-2 py-2">Marks each</th>
              <th className="border-b border-line px-2 py-2">Printed</th>
              <th className="border-b border-line px-2 py-2">Answer</th>
              <th className="border-b border-line px-2 py-2">Choice</th>
              <th className="border-b border-line px-2 py-2 text-center">Marks</th>
              <th className="border-b border-line px-2 py-2" />
            </tr>
          </thead>
          <tbody>
            {p.parts.map((part, i) => (
              <Fragment key={i}>
                <tr>
                  <td className="border-b border-line px-2 py-1.5">
                    <Input
                      aria-label="Number as printed"
                      title="As printed, e.g. I, II, IX a"
                      placeholder={`${i + 1}`}
                      className="h-9 w-16 px-2 text-center"
                      value={part.label}
                      onChange={(e) => setPart(i, { label: e.target.value })}
                    />
                  </td>
                  <td className="border-b border-line px-2 py-1.5">
                    <Input
                      aria-label="Section"
                      placeholder="e.g. Section A"
                      className="h-9 w-28"
                      value={part.section}
                      onChange={(e) => setPart(i, { section: e.target.value })}
                    />
                  </td>
                  <td className="border-b border-line px-2 py-1.5">
                    <Input
                      aria-label="Heading"
                      className="h-9 min-w-52"
                      value={part.title}
                      onChange={(e) => setPart(i, { title: e.target.value })}
                    />
                  </td>
                  <td className="border-b border-line px-2 py-1.5">
                    <Select
                      aria-label="Question type"
                      className="h-9"
                      value={part.question_type}
                      onChange={(e) =>
                        setPart(i, {
                          question_type: e.target.value as PatternPart['question_type'],
                        })
                      }
                    >
                      {QUESTION_TYPES.map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                    </Select>
                  </td>
                  <td className="border-b border-line px-2 py-1.5">
                    {part.question_type === 'mcq' ? (
                      <Select
                        aria-label="Options per question"
                        title="Options per question, e.g. 3 for (a) (b) (c)"
                        className="h-9 w-16"
                        value={part.options}
                        onChange={(e) => setPart(i, { options: Number(e.target.value) })}
                      >
                        {[2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </Select>
                    ) : (
                      <span className="px-2 text-muted">-</span>
                    )}
                  </td>
                  <td className="border-b border-line px-2 py-1.5">
                    <NumberInput
                      label="Marks each"
                      value={part.marks_each}
                      onChange={(n) => setPart(i, { marks_each: n })}
                    />
                    <input
                      aria-label="Marks per question, if different"
                      title='Only if the questions carry different marks, e.g. "3, 2" for "3 + 2 = 5"'
                      placeholder="e.g. 3, 2"
                      className="mt-1 w-20 rounded border border-line bg-surface px-1.5 py-0.5 text-xs"
                      defaultValue={(part.marks_list ?? []).join(', ')}
                      onBlur={(e) => {
                        const list = parseMarksList(e.target.value)
                        setPart(i, {
                          marks_list: list,
                          ...(list.length ? { printed: list.length, to_answer: list.length } : {}),
                        })
                      }}
                    />
                  </td>
                  <td className="border-b border-line px-2 py-1.5">
                    <NumberInput
                      label="Printed"
                      value={part.printed}
                      onChange={(n) => setPart(i, { printed: n })}
                    />
                  </td>
                  <td className="border-b border-line px-2 py-1.5">
                    {part.choice === 'any' ? (
                      <NumberInput
                        label="Answer"
                        value={part.to_answer}
                        onChange={(n) => setPart(i, { to_answer: n })}
                      />
                    ) : (
                      <span className="px-2 text-muted">{part.printed}</span>
                    )}
                  </td>
                  <td className="border-b border-line px-2 py-1.5">
                    <Select
                      aria-label="Choice"
                      className="h-9"
                      value={part.choice}
                      onChange={(e) =>
                        setPart(i, { choice: e.target.value as PatternPart['choice'] })
                      }
                    >
                      {CHOICES.map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                    </Select>
                  </td>
                  <td className="border-b border-line px-2 py-1.5 text-center font-medium">
                    {partMarks(part)}
                  </td>
                  <td className="border-b border-line px-2 py-1.5 whitespace-nowrap">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Move up"
                      disabled={i === 0}
                      onClick={() => move(i, -1)}
                    >
                      <ArrowUp size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Move down"
                      disabled={i === p.parts.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      <ArrowDown size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Remove part"
                      onClick={() => setP({ ...p, parts: p.parts.filter((_, k) => k !== i) })}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </td>
                </tr>
                <tr>
                  <td colSpan={12} className="border-b-2 border-line px-2 pb-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-muted">Format from the paper:</span>
                      <Input
                        aria-label="Example item from the paper"
                        title="New questions are written in exactly this format"
                        placeholder="An item as printed, e.g. Cavity - a. Calculate b. a hollow space c. Charm"
                        className="h-8 min-w-80 flex-1 text-xs"
                        value={part.example}
                        onChange={(e) => setPart(i, { example: e.target.value })}
                      />
                      <Select
                        aria-label="Layout"
                        className="h-8 w-auto text-xs"
                        value={part.layout}
                        onChange={(e) =>
                          setPart(i, { layout: e.target.value as PatternPart['layout'] })
                        }
                      >
                        <option value="list">Numbered questions</option>
                        <option value="passage">One passage, questions on it</option>
                        <option value="pairs">Two matching columns</option>
                      </Select>
                      <Select
                        aria-label="Option letters"
                        className="h-8 w-auto text-xs"
                        value={part.option_style}
                        onChange={(e) =>
                          setPart(i, {
                            option_style: e.target.value as PatternPart['option_style'],
                          })
                        }
                      >
                        <option value="(a)">(a) (b) (c)</option>
                        <option value="a.">a. b. c.</option>
                        <option value="a)">a) b) c)</option>
                        <option value="அ)">அ) ஆ) இ)</option>
                      </Select>
                    </div>
                  </td>
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setP({ ...p, parts: [...p.parts, blankPart()] })}
        >
          <Plus size={14} aria-hidden /> Add part
        </Button>
        <span
          className={cn('text-sm font-medium', sum === p.total_marks ? 'text-ok' : 'text-mark')}
        >
          Parts add up to {sum} of {p.total_marks} marks
        </span>
      </div>
      {problems.length > 0 && (
        <ul className="space-y-0.5 rounded-md bg-mark-soft p-3 text-sm text-mark" role="alert">
          {problems.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      )}
      <div className="flex justify-end gap-2 border-t border-line pt-3">
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button
          onClick={() => save.mutate()}
          disabled={problems.length > 0 || p.name.trim().length < 2 || save.isPending}
        >
          Save pattern
        </Button>
      </div>
    </div>
  )
}

export function PatternsPage() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const table = useTable<Pattern>(['patterns', 'page'], '/school/patterns')
  const [editing, setEditing] = useState<{
    body: PatternBody
    id: string | null
    key: number
  } | null>(null)
  const [choosing, setChoosing] = useState(false)
  const [sample, setSample] = useState<File | null>(null)
  const [reading, setReading] = useState(false)
  const [readError, setReadError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Pattern | null>(null)
  const opened = useRef(0) // a new number each time, so the builder starts fresh

  const open = (body: PatternBody, id: string | null) => {
    setChoosing(false)
    opened.current += 1
    setEditing({ body, id, key: opened.current })
  }
  const fromDefault = async () =>
    open((await api<PatternDraft>('/school/patterns/default')).pattern, null)
  const fromSample = async () => {
    if (!sample) return
    setReading(true)
    setReadError(null)
    try {
      const form = new FormData()
      form.append('file', sample)
      const draft = await api<PatternDraft>('/school/patterns/from-sample', {
        method: 'POST',
        form,
      })
      open(draft.pattern, null)
      toast('Pattern read from the sample paper. Check it before saving.')
    } catch (err) {
      setReadError(err instanceof Error ? err.message : 'Could not read the sample paper.')
    } finally {
      setReading(false)
    }
  }
  const remove = useMutation({
    mutationFn: (x: Pattern) => api(`/school/patterns/${x.id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['patterns'] })
      setDeleting(null)
      toast('Pattern removed.')
    },
    onError: (err) => {
      setDeleting(null)
      toast(err.message, 'error')
    },
  })

  return (
    <>
      <PageHeader title="Question paper patterns">
        The layout of a paper: its parts, marks and choices. Start from the standard pattern, or
        read your own from a sample paper.
      </PageHeader>
      <Toolbar>
        <Button
          onClick={() => {
            setSample(null)
            setReadError(null)
            setChoosing(true)
          }}
        >
          <Plus size={16} aria-hidden /> New pattern
        </Button>
      </Toolbar>
      <Panel>
        <TableControls
          search={table.search}
          onSearch={table.setSearch}
          placeholder="Search patterns"
        />
        <TableBody
          query={table.query}
          onPage={table.setPage}
          isFiltered={table.isFiltered}
          emptyTitle="No patterns yet"
          emptyText="Create one from the standard pattern or a sample paper."
        >
          {(items) => (
            <Table>
              <thead>
                <tr>
                  <Th>Pattern</Th>
                  <Th className="w-24 text-center">Marks</Th>
                  <Th className="w-24 text-center">Parts</Th>
                  <Th className="w-28">Time</Th>
                  <Th className="w-48 text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((x) => (
                  <tr key={x.id}>
                    <Td className="max-w-80">
                      <div className="flex items-center gap-2">
                        <Truncate text={x.name} className="font-medium" />
                        {x.problems.length > 0 && <Badge tone="mark">Needs fixing</Badge>}
                      </div>
                    </Td>
                    <Td className="text-center">{x.total_marks}</Td>
                    <Td className="text-center">{x.parts.length}</Td>
                    <Td>{x.duration_minutes} min</Td>
                    <Td>
                      <Actions>
                        <Button variant="ghost" size="sm" onClick={() => open(x, x.id)}>
                          <Pencil size={14} aria-hidden /> Edit
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleting(x)}>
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

      <Dialog open={choosing} onClose={() => setChoosing(false)} title="New pattern" wide>
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              onClick={fromDefault}
              className="rounded-md border border-field p-4 text-left hover:border-ink hover:bg-ink-soft"
            >
              <span className="block font-medium">Start from the standard pattern</span>
              <span className="mt-1 block text-sm text-muted">
                100 marks: MCQ, fill in the blanks, true or false, match, short, long and either/or
                answers.
              </span>
            </button>
            <button
              onClick={() =>
                open(
                  {
                    name: 'New pattern',
                    exam_title: '',
                    numbering: 'continuous',
                    total_marks: 50,
                    duration_minutes: 120,
                    instructions: '',
                    parts: [blankPart()],
                  },
                  null,
                )
              }
              className="rounded-md border border-field p-4 text-left hover:border-ink hover:bg-ink-soft"
            >
              <span className="block font-medium">Start empty</span>
              <span className="mt-1 block text-sm text-muted">Add each part yourself.</span>
            </button>
          </div>
          <div className="rounded-md border border-line p-4">
            <p className="font-medium">Read it from a sample paper</p>
            <p className="mb-3 text-sm text-muted">
              Upload a previous question paper (PDF or a clear photo). The AI reads its parts, marks
              and choices.
            </p>
            <FilePicker
              file={sample}
              onChange={setSample}
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              hint="PDF, JPG or PNG, up to 20 MB"
            />
            <FormError message={readError} />
            <div className="mt-3 flex justify-end">
              <Button onClick={fromSample} disabled={!sample || reading}>
                <Upload size={16} aria-hidden />{' '}
                {reading ? 'Reading the paper...' : 'Read the pattern'}
              </Button>
            </div>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit pattern' : 'New pattern'}
        wide
      >
        {editing && (
          <Builder
            key={editing.key}
            initial={editing.body}
            patternId={editing.id}
            onDone={() => setEditing(null)}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={`Remove ${deleting?.name}?`}
        message="A pattern used by an exam can't be removed; choose another pattern for that exam first."
        confirmLabel="Remove"
        danger
        busy={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </>
  )
}
