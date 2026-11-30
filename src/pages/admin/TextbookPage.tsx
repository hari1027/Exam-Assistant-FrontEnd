import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Pencil, RotateCw, Sparkles, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { BookStatus } from '@/components/library/BookStatus'
import { PageImage } from '@/components/library/PageImage'
import { Button } from '@/components/ui/button'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { Field, FormError, Input, Select } from '@/components/ui/field'
import { ErrorNote, Panel, Spinner, Truncate } from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { STANDARDS } from '@/hooks/school'
import { api } from '@/lib/api'
import { SUBJECT_SUGGESTIONS, TERMS, termLabel } from '@/lib/library'
import type { TextbookDetail } from '@/lib/types'
import { cn } from '@/lib/utils'

/** The detected chapters (read-only) beside a picture of each page. */
function ChapterList({ book }: { book: TextbookDetail }) {
  const [preview, setPreview] = useState(book.chapters[0]?.start_page ?? 1)
  const current = book.chapters.find((c) => c.start_page <= preview && preview <= c.end_page)

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_28rem]">
      <Panel>
        <div className="border-b border-line px-4 py-3">
          <h2 className="font-semibold">Chapters ({book.chapters.length})</h2>
          <p className="text-sm text-muted">
            Found automatically. Click a chapter to see its first page.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] border-collapse text-sm">
            <thead>
              <tr>
                <th className="w-16 border-b border-line px-4 py-2 text-left text-xs font-semibold text-muted">
                  No.
                </th>
                <th className="border-b border-line px-4 py-2 text-left text-xs font-semibold text-muted">
                  Title
                </th>
                <th className="w-32 border-b border-line px-4 py-2 text-left text-xs font-semibold text-muted">
                  Pages
                </th>
                <th className="w-24 border-b border-line px-4 py-2 text-center text-xs font-semibold text-muted">
                  Passages
                </th>
              </tr>
            </thead>
            <tbody>
              {book.chapters.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => setPreview(c.start_page)}
                  className={cn(
                    'cursor-pointer hover:bg-ink-soft',
                    current?.id === c.id && 'bg-ink-soft',
                  )}
                >
                  <td className="border-b border-line px-4 py-2.5 font-medium">{c.number}</td>
                  <td className="max-w-md border-b border-line px-4 py-2.5">
                    <Truncate text={c.title} />
                  </td>
                  <td className="border-b border-line px-4 py-2.5 text-muted">
                    {c.start_page}–{c.end_page}
                  </td>
                  <td className="border-b border-line px-4 py-2.5 text-center text-muted">
                    {c.chunk_count}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel className="flex max-h-[52rem] flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
          <h2 className="font-semibold">Page preview</h2>
          <div className="flex items-center gap-2 text-sm text-muted">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Previous page"
              disabled={preview <= 1}
              onClick={() => setPreview((p) => p - 1)}
            >
              ‹
            </Button>
            <Input
              aria-label="Page to preview"
              inputMode="numeric"
              className="h-8 w-16 px-2 text-center"
              value={preview}
              onChange={(e) => {
                const n = Number(e.target.value.replace(/\D/g, ''))
                if (n >= 1 && n <= book.page_count) setPreview(n)
              }}
            />
            of {book.page_count}
            <Button
              variant="ghost"
              size="icon"
              aria-label="Next page"
              disabled={preview >= book.page_count}
              onClick={() => setPreview((p) => p + 1)}
            >
              ›
            </Button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3">
          <PageImage
            basePath={`/admin/library/textbooks/${book.id}`}
            page={preview}
            alt={`Page ${preview}`}
          />
        </div>
        {current && (
          <p
            className="truncate border-t border-line px-4 py-2 text-xs text-muted"
            title={current.title}
          >
            In chapter {current.number}: {current.title}
          </p>
        )}
      </Panel>
    </div>
  )
}

function EditDetails({ book, onClose }: { book: TextbookDetail; onClose: () => void }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [title, setTitle] = useState(book.title)
  const [standard, setStandard] = useState(String(book.standard))
  const [subject, setSubject] = useState(book.subject)
  const [term, setTerm] = useState(String(book.term))
  const [error, setError] = useState<string | null>(null)
  const save = useMutation({
    mutationFn: () =>
      api(`/admin/library/textbooks/${book.id}`, {
        method: 'PATCH',
        json: {
          title: title.trim(),
          standard: Number(standard),
          subject: subject.trim(),
          term: Number(term),
        },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['library'] })
      toast('Book details saved.')
      onClose()
    },
    onError: (err) => setError(err.message),
  })
  return (
    <Dialog
      open
      onClose={onClose}
      title="Edit book details"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => save.mutate()}
            disabled={title.trim().length < 2 || subject.trim().length < 2}
          >
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <FormError message={error} />
        <Field label="Title" htmlFor="etitle">
          <Input id="etitle" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Standard" htmlFor="estd">
            <Select id="estd" value={standard} onChange={(e) => setStandard(e.target.value)}>
              {STANDARDS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Subject" htmlFor="esubj">
            <Input
              id="esubj"
              list="edit-subjects"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
            <datalist id="edit-subjects">
              {SUBJECT_SUGGESTIONS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </Field>
          <Field label="Term" htmlFor="eterm">
            <Select id="eterm" value={term} onChange={(e) => setTerm(e.target.value)}>
              {TERMS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <p className="text-xs text-muted">
          Teachers see this book when its standard and subject match a subject they teach.
        </p>
      </div>
    </Dialog>
  )
}

export function TextbookPage() {
  const { textbookId = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [confirm, setConfirm] = useState<'delete' | 'reread' | 'detect' | null>(null)
  const book = useQuery({
    queryKey: ['library', textbookId],
    queryFn: () => api<TextbookDetail>(`/admin/library/textbooks/${textbookId}`),
    refetchInterval: (q) =>
      q.state.data && ['queued', 'processing'].includes(q.state.data.status) ? 2000 : false,
  })

  const afterAction = (message: string) => async () => {
    await queryClient.invalidateQueries({ queryKey: ['library'] })
    setConfirm(null)
    toast(message)
  }
  const onError = (err: Error) => toast(err.message, 'error')
  const detect = useMutation({
    mutationFn: () =>
      api(`/admin/library/textbooks/${textbookId}/detect-chapters`, { method: 'POST' }),
    onSuccess: afterAction('Finding the chapters again...'),
    onError,
  })
  const reread = useMutation({
    mutationFn: () => api(`/admin/library/textbooks/${textbookId}/reprocess`, { method: 'POST' }),
    onSuccess: afterAction('Reading the book again.'),
    onError,
  })
  const remove = useMutation({
    mutationFn: () => api(`/admin/library/textbooks/${textbookId}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['library'] })
      toast('Book removed from the library.')
      navigate('/admin/library')
    },
    onError,
  })

  if (book.isPending) return <Spinner />
  if (book.isError) return <ErrorNote error={book.error} />
  const b = book.data
  const working = b.status === 'queued' || b.status === 'processing'
  const wholeBookOnly =
    b.status === 'ready' && b.chapters.length === 1 && b.chapters[0].title === 'Whole book'

  return (
    <>
      <Link
        to="/admin/library"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft size={14} aria-hidden /> Textbook library
      </Link>
      <PageHeader title={b.title}>
        Standard {b.standard}, {b.subject}, {termLabel(b.term)}. {b.page_count} pages, from{' '}
        {b.source_filename}.
      </PageHeader>

      <Panel className="mb-4 flex flex-wrap items-center gap-4 p-4">
        <BookStatus status={b.status} progress={b.progress} />
        <p className="min-w-60 flex-1 text-sm text-muted" aria-live="polite">
          {b.message}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
            <Pencil size={14} aria-hidden /> Edit details
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setConfirm('detect')}
            disabled={working}
          >
            <Sparkles size={14} aria-hidden /> Detect chapters again
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setConfirm('reread')}
            disabled={working}
          >
            <RotateCw size={14} aria-hidden /> Read again
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setConfirm('delete')}
            disabled={working}
          >
            <Trash2 size={14} aria-hidden /> Remove
          </Button>
        </div>
      </Panel>

      {wholeBookOnly && (
        <Panel className="mb-4 border-ink bg-ink-soft p-4 text-sm">
          <p className="font-medium text-text">The chapters weren't found automatically.</p>
          <p className="mt-1 text-muted">
            Choose <strong>Detect chapters again</strong>: the AI reads the book's Contents page and
            page headings to find them. Meanwhile the book can still be used, as one chapter.
          </p>
        </Panel>
      )}

      {b.status === 'ready' ? (
        // key: the list starts fresh whenever the chapters change
        <ChapterList key={b.updated_at} book={b} />
      ) : working ? (
        <Panel className="p-6 text-sm text-muted">
          The chapters appear here when reading finishes. Long books take a few minutes; you can
          leave this page meanwhile.
        </Panel>
      ) : (
        <Panel className="p-6 text-sm text-muted">
          Reading failed. Check that the PDF opens correctly, then choose "Read again".
        </Panel>
      )}

      {editing && <EditDetails book={b} onClose={() => setEditing(false)} />}
      <ConfirmDialog
        open={confirm === 'detect'}
        onClose={() => setConfirm(null)}
        title="Detect the chapters again?"
        message="The chapters are found again from the text already read: from the PDF's bookmarks, its Contents page or its page headings. The PDF is not read again."
        confirmLabel="Detect chapters"
        busy={detect.isPending}
        onConfirm={() => detect.mutate()}
      />
      <ConfirmDialog
        open={confirm === 'reread'}
        onClose={() => setConfirm(null)}
        title="Read this book again?"
        message="The PDF is read again from the start, and the chapters are detected again."
        confirmLabel="Read again"
        busy={reread.isPending}
        onConfirm={() => reread.mutate()}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        onClose={() => setConfirm(null)}
        title="Remove this book?"
        message="Teachers will no longer be able to use it, and their conversations about it are deleted. This can't be undone."
        confirmLabel="Remove book"
        danger
        busy={remove.isPending}
        onConfirm={() => remove.mutate()}
      />
    </>
  )
}
