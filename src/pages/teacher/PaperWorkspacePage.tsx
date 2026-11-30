import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Eye,
  EyeOff,
  ListChecks,
  Pencil,
  RotateCw,
  ScanSearch,
  Send,
  Trash2,
  Undo2,
  Wand2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { Downloads, Issues, MixSummary, StatusBadge } from '@/components/papers/PaperBits'
import { PaperView } from '@/components/papers/PaperView'
import { Button } from '@/components/ui/button'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { Field, FormError, Input } from '@/components/ui/field'
import { ErrorNote, Panel, Spinner } from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import type { Paper, PaperQuestion } from '@/lib/types'

const EXAMPLES = [
  'Replace question 2 in part I with a harder one.',
  'Give a different question for question 1 in part III, from chapter 2.',
  'Write new questions for Part II.',
  'Fill all the empty places.',
]

function EditQuestion({
  paper,
  q,
  onClose,
}: {
  paper: Paper
  q: PaperQuestion
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [text, setText] = useState(q.text)
  const [answer, setAnswer] = useState(q.answer)
  const [options, setOptions] = useState<string[]>(
    q.question_type === 'mcq' ? [...q.options, '', '', '', ''].slice(0, 4) : [],
  )
  const [error, setError] = useState<string | null>(null)
  const save = useMutation({
    mutationFn: () =>
      api<Paper>(`/school/papers/${paper.id}/questions/${q.id}`, {
        method: 'PATCH',
        json: { text, answer, ...(options.length ? { options } : {}) },
      }),
    onSuccess: (p) => {
      queryClient.setQueryData(['paper', paper.id], p)
      onClose()
    },
    onError: (err) => setError(err.message),
  })
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Edit question ${q.number}${q.variant ? ` (${q.variant})` : ''}`}
      wide
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => save.mutate()} disabled={text.trim().length < 2}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <FormError message={error} />
        <Field label="Question" htmlFor="qtext">
          <textarea
            id="qtext"
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full rounded-md border border-field bg-surface px-3 py-2 text-sm focus:border-ink focus:outline-none"
          />
        </Field>
        {options.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {options.map((o, i) => (
              <Field key={i} label={`Option (${'abcd'[i]})`} htmlFor={`opt${i}`}>
                <Input
                  id={`opt${i}`}
                  value={o}
                  onChange={(e) =>
                    setOptions((cur) => cur.map((x, k) => (k === i ? e.target.value : x)))
                  }
                />
              </Field>
            ))}
          </div>
        )}
        <Field label="Answer" htmlFor="qans">
          <textarea
            id="qans"
            rows={2}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            className="w-full rounded-md border border-field bg-surface px-3 py-2 text-sm focus:border-ink focus:outline-none"
          />
        </Field>
      </div>
    </Dialog>
  )
}

function ChatPanel({ paper }: { paper: Paper }) {
  const queryClient = useQueryClient()
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const send = useMutation({
    mutationFn: (message: string) =>
      api<{ reply: string; changes: string[]; paper: Paper }>(`/school/papers/${paper.id}/chat`, {
        method: 'POST',
        json: { message },
      }),
    onMutate: () => setError(null),
    onSuccess: (r) => {
      queryClient.setQueryData(['paper', paper.id], r.paper)
      setText('')
    },
    onError: (err) => setError(err.message),
  })
  useEffect(() => {
    // Braces matter: newer browsers return a Promise from scrollIntoView, and an
    // effect must return nothing (or a cleanup function), never a Promise.
    end.current?.scrollIntoView({ block: 'end' })
  }, [paper.chat.length])
  const go = (message = text) =>
    message.trim().length >= 2 && !send.isPending && send.mutate(message.trim())

  return (
    <Panel className="flex max-h-[34rem] flex-col">
      <h2 className="border-b border-line px-4 py-3 font-semibold">Ask for changes</h2>
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm">
        {paper.chat.length === 0 && (
          <div className="space-y-2">
            <p className="text-muted">
              Tell me which questions to change, using the numbers on the paper (for example
              "question 3 in part II"). The pattern (parts, marks and choices) is set by the
              principal.
            </p>
            {EXAMPLES.map((e) => (
              <button
                key={e}
                onClick={() => go(e)}
                disabled={!paper.can_edit}
                className="block w-full rounded-md border border-field px-3 py-1.5 text-left hover:border-ink hover:bg-ink-soft"
              >
                {e}
              </button>
            ))}
          </div>
        )}
        {paper.chat.map((m, i) =>
          m.role === 'user' ? (
            <p
              key={i}
              className="ml-6 rounded-lg bg-ink px-3 py-2 whitespace-pre-wrap text-white dark:text-paper"
            >
              {m.content}
            </p>
          ) : (
            <p key={i} className="mr-6 rounded-lg border border-line px-3 py-2 whitespace-pre-wrap">
              {m.content}
            </p>
          ),
        )}
        {send.isPending && <p className="text-muted">Working on it...</p>}
        {error && <p className="rounded-md bg-mark-soft px-3 py-2 text-mark">{error}</p>}
        <div ref={end} />
      </div>
      <form
        className="flex gap-2 border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault()
          go()
        }}
      >
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            paper.can_edit ? 'e.g. replace Q12 with a question on friction' : 'The paper is locked'
          }
          aria-label="Ask for a change"
          disabled={!paper.can_edit}
        />
        <Button
          type="submit"
          aria-label="Send"
          disabled={!paper.can_edit || text.trim().length < 2 || send.isPending}
        >
          <Send size={16} />
        </Button>
      </form>
    </Panel>
  )
}

export function PaperWorkspacePage() {
  const { paperId = '' } = useParams()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [showAnswers, setShowAnswers] = useState(false)
  const [editing, setEditing] = useState<PaperQuestion | null>(null)
  const [confirm, setConfirm] = useState<'rewrite' | 'submit' | null>(null)
  const paper = useQuery({
    queryKey: ['paper', paperId],
    queryFn: () => api<Paper>(`/school/papers/${paperId}`),
    refetchInterval: (q) => (q.state.data?.status === 'generating' ? 2000 : false),
  })
  const act = useMutation({
    mutationFn: ({
      path,
      method = 'POST',
      json,
    }: {
      path: string
      method?: 'POST' | 'DELETE'
      json?: unknown
    }) => api<Paper>(`/school/papers/${paperId}${path}`, { method, json }),
    onSuccess: (p) => queryClient.setQueryData(['paper', paperId], p),
    onError: (err) => toast(err.message, 'error'),
  })
  const review = useMutation({
    mutationFn: () =>
      api<{ reply: string; changes: string[]; paper: Paper }>(`/school/papers/${paperId}/review`, {
        method: 'POST',
      }),
    onSuccess: (r) => {
      queryClient.setQueryData(['paper', paperId], r.paper)
      toast(r.reply)
    },
    onError: (err) => toast(err.message, 'error'),
  })
  const rewrite = useMutation({
    mutationFn: () => api<Paper>(`/school/exams/${paper.data!.exam_id}/paper`, { method: 'POST' }),
    onSuccess: (p) => {
      queryClient.setQueryData(['paper', paperId], p)
      setConfirm(null)
    },
    onError: (err) => toast(err.message, 'error'),
  })

  if (paper.isPending) return <Spinner />
  if (paper.isError) return <ErrorNote error={paper.error} />
  const p = paper.data
  const errors = p.issues.filter((i) => i.level === 'error').length

  const actions = (q: PaperQuestion) =>
    p.can_edit ? (
      <div className="flex flex-col items-end gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
        <div className="flex gap-0.5">
          <Button
            variant="ghost"
            size="sm"
            title="Write a different question"
            onClick={() =>
              act.mutate({ path: `/questions/${q.id}/regenerate`, json: { mode: 'different' } })
            }
          >
            Different
          </Button>
          <Button
            variant="ghost"
            size="sm"
            title="Write a harder question"
            onClick={() =>
              act.mutate({ path: `/questions/${q.id}/regenerate`, json: { mode: 'harder' } })
            }
          >
            Harder
          </Button>
          <Button
            variant="ghost"
            size="sm"
            title="Write an easier question"
            onClick={() =>
              act.mutate({ path: `/questions/${q.id}/regenerate`, json: { mode: 'easier' } })
            }
          >
            Easier
          </Button>
        </div>
        <div className="flex gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Edit question"
            title="Edit"
            onClick={() => setEditing(q)}
          >
            <Pencil size={14} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Remove question"
            title="Remove"
            onClick={() => act.mutate({ path: `/questions/${q.id}`, method: 'DELETE' })}
          >
            <Trash2 size={14} />
          </Button>
        </div>
      </div>
    ) : null

  return (
    <>
      <Link
        to="/teacher/papers"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft size={14} aria-hidden /> Question papers
      </Link>
      <PageHeader title={p.title}>
        <span className="flex flex-wrap items-center gap-3">
          <StatusBadge status={p.status} />
          <MixSummary paper={p} />
          <span className="text-sm text-muted">{p.total_marks} marks</span>
        </span>
      </PageHeader>
      {p.book_split && p.book_split.length > 1 && p.status !== 'generating' && (
        <p className="-mt-2 mb-3 text-sm text-muted">
          Marks by book:{' '}
          {p.book_split.map((b, i) => (
            <span key={b.textbook_id}>
              {i > 0 && ' · '}
              <span className="text-ink">{b.title}</span> {b.marks} ({b.actual_percent} %, asked{' '}
              {b.percent} %)
            </span>
          ))}
        </p>
      )}

      {p.status === 'generating' ? (
        <Panel className="max-w-xl p-6">
          <p className="font-medium">Writing your paper...</p>
          <p className="mt-1 text-sm text-muted" aria-live="polite">
            {p.message}
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded bg-line">
            <div
              className="h-full bg-ink transition-[width] duration-500"
              style={{ width: `${Math.max(4, p.progress)}%` }}
            />
          </div>
          <p className="mt-3 text-xs text-muted">
            This takes a minute or two (one AI request per part). You can leave this page; it keeps
            going.
          </p>
        </Panel>
      ) : (
        <>
          {p.status === 'returned' && p.review_comment && (
            <Panel className="mb-4 border-mark bg-mark-soft p-4 text-sm">
              <p className="font-medium text-mark">The principal returned the paper</p>
              <p className="mt-1 whitespace-pre-wrap">{p.review_comment}</p>
            </Panel>
          )}
          {p.status === 'submitted' && (
            <Panel className="mb-4 p-4 text-sm">
              Submitted. The principal will approve it or return it with comments.
            </Panel>
          )}
          {p.status === 'approved' && (
            <Panel className="mb-4 space-y-3 p-4 text-sm">
              <p className="font-medium text-ok">
                Approved. Download the paper and its answer key:
              </p>
              <Downloads paper={p} />
            </Panel>
          )}
          {p.message && p.status === 'draft' && (
            <p className="mb-3 text-sm text-muted">{p.message}</p>
          )}

          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setShowAnswers((s) => !s)}>
              {showAnswers ? <EyeOff size={14} aria-hidden /> : <Eye size={14} aria-hidden />}{' '}
              {showAnswers ? 'Hide answers' : 'Show answers'}
            </Button>
            {p.can_edit && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!p.last_change}
                  title={p.last_change ? `Undo: ${p.last_change}` : 'Nothing to undo'}
                  onClick={() => act.mutate({ path: '/undo' })}
                >
                  <Undo2 size={14} aria-hidden /> Undo
                  {p.last_change ? `: ${p.last_change.slice(0, 40)}` : ''}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => act.mutate({ path: '/fill-missing' })}
                >
                  <ListChecks size={14} aria-hidden /> Fill missing questions
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  title="An AI check of every question and answer, like a senior teacher"
                  onClick={() => review.mutate()}
                  disabled={review.isPending}
                >
                  <ScanSearch size={14} aria-hidden /> Review the paper
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setConfirm('rewrite')}>
                  <RotateCw size={14} aria-hidden /> Write the whole paper again
                </Button>
                <Button
                  size="sm"
                  className="ml-auto"
                  disabled={errors > 0}
                  title={errors ? 'Fix the errors first' : ''}
                  onClick={() => setConfirm('submit')}
                >
                  <Wand2 size={14} aria-hidden /> Submit for approval
                </Button>
              </>
            )}
          </div>

          <div className="grid gap-4 xl:grid-cols-[1fr_24rem]">
            <Panel className="p-5">
              <PaperView paper={p} showAnswers={showAnswers} actions={actions} />
            </Panel>
            <div className="space-y-4">
              <Panel className="p-4">
                <h2 className="mb-2 font-semibold">Checks</h2>
                <Issues paper={p} />
              </Panel>
              <ChatPanel paper={p} />
            </div>
          </div>
        </>
      )}

      {editing && <EditQuestion paper={p} q={editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={confirm === 'rewrite'}
        onClose={() => setConfirm(null)}
        title="Write the whole paper again?"
        message="Every question is written afresh. You can undo this afterwards."
        confirmLabel="Write again"
        busy={rewrite.isPending}
        onConfirm={() => rewrite.mutate()}
      />
      <ConfirmDialog
        open={confirm === 'submit'}
        onClose={() => setConfirm(null)}
        title="Submit the paper for approval?"
        message="The principal will review it. You can't change it while it is with them."
        confirmLabel="Submit"
        busy={act.isPending}
        onConfirm={() => {
          act.mutate({ path: '/submit' })
          setConfirm(null)
        }}
      />
    </>
  )
}
