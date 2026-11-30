import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BookOpen, LoaderCircle, MessageSquareText, Plus, Send, Square, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { Answer } from '@/components/library/Answer'
import { PageImage } from '@/components/library/PageImage'
import { termLabel } from '@/lib/library'
import { Button } from '@/components/ui/button'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { EmptyState, ErrorNote, Panel, Spinner } from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { ApiError, api, apiStream } from '@/lib/api'
import type {
  ChatMessage,
  Citation,
  Exchange,
  LibraryBook,
  Page,
  Thread,
  ThreadDetail,
} from '@/lib/types'
import { cn } from '@/lib/utils'

const SUGGESTIONS = [
  'Give 5 choose-the-correct-answer questions from chapter 1, with answers.',
  'Summarise chapter 1 with its key terms.',
  'Make 5 fill-in-the-blanks and 5 true-or-false questions from chapter 1.',
  'How many chapters are there, and what is each about?',
]

// ------------------------------------------------------------------ starting a conversation

function NewConversation({ onStarted }: { onStarted: (thread: Thread) => void }) {
  const toast = useToast()
  const books = useQuery({
    queryKey: ['my-books'],
    queryFn: () => api<LibraryBook[]>('/school/library/textbooks'),
  })
  const [bookId, setBookId] = useState<string | null>(null)
  const [chapters, setChapters] = useState<string[]>([])
  const start = useMutation({
    mutationFn: () =>
      api<Thread>('/school/chat/threads', {
        method: 'POST',
        json: { textbook_id: bookId, chapter_ids: chapters },
      }),
    onSuccess: onStarted,
    onError: (err) => toast(err.message, 'error'),
  })

  if (books.isPending) return <Spinner />
  if (books.isError) return <ErrorNote error={books.error} />
  if (books.data.length === 0) {
    return (
      <EmptyState title="No textbooks for your subjects yet">
        Books appear here once the app owner adds the textbook for a subject you teach this year,
        with the same standard and subject name.
      </EmptyState>
    )
  }
  const book = books.data.find((b) => b.id === bookId)

  return (
    <div className="space-y-5 p-5">
      <div>
        <h2 className="font-semibold">1. Choose a textbook</h2>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {books.data.map((b) => (
            <button
              key={b.id}
              onClick={() => {
                setBookId(b.id)
                setChapters([])
              }}
              className={cn(
                'flex items-start gap-3 rounded-md border p-3 text-left transition-colors',
                b.id === bookId ? 'border-ink bg-ink-soft' : 'border-field hover:border-ink',
              )}
            >
              <BookOpen size={18} className="mt-0.5 shrink-0 text-ink" aria-hidden />
              <span className="min-w-0">
                <span className="block truncate font-medium" title={b.title}>
                  {b.title}
                </span>
                <span className="block text-xs text-muted">
                  Standard {b.standard}, {b.subject}, {termLabel(b.term)}, {b.chapters.length}{' '}
                  chapters
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>

      {book && (
        <div>
          <h2 className="font-semibold">2. Which chapters? (optional)</h2>
          <p className="text-sm text-muted">Leave all unticked to ask about the whole book.</p>
          <div className="mt-2 max-h-64 space-y-1 overflow-y-auto rounded-md border border-line p-2">
            {book.chapters.map((c) => (
              <label
                key={c.id}
                className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-ink-soft"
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
                <span className="ml-auto shrink-0 text-xs text-muted">
                  pages {c.start_page}–{c.end_page}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      <Button onClick={() => start.mutate()} disabled={!bookId || start.isPending}>
        <MessageSquareText size={16} aria-hidden /> Start conversation
      </Button>
    </div>
  )
}

// ------------------------------------------------------------------ one message

function Sources({
  citations,
  active,
  onToggle,
  textbookId,
}: {
  citations: Citation[]
  active: number | null
  onToggle: (n: number) => void
  textbookId: string
}) {
  const [viewing, setViewing] = useState<Citation | null>(null)
  if (!citations.length) return null
  const open = citations.find((c) => c.n === active)
  return (
    <div className="mt-3 border-t border-line pt-2">
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
        Sources:
        {citations.map((c) => (
          <button
            key={c.n}
            onClick={() => onToggle(c.n)}
            title={`Chapter ${c.chapter_number}: ${c.chapter_title}, page ${c.page}`}
            className={cn(
              'max-w-full truncate rounded border px-2 py-0.5',
              active === c.n
                ? 'border-ink bg-ink-soft text-ink'
                : 'border-line hover:border-ink hover:text-ink',
            )}
          >
            [{c.n}] Ch. {c.chapter_number}, p. {c.page}
          </button>
        ))}
      </div>
      {open && (
        <blockquote className="mt-2 rounded-md border-l-2 border-ink bg-paper p-3 text-sm">
          <div className="mb-1 text-xs font-medium text-muted">
            Chapter {open.chapter_number}: {open.chapter_title}, page {open.page}
          </div>
          {open.text}
          {open.text.length >= 600 ? '...' : ''}
          <div className="mt-2">
            <Button variant="secondary" size="sm" onClick={() => setViewing(open)}>
              View page {open.page}
            </Button>
          </div>
        </blockquote>
      )}
      <Dialog
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title={
          viewing
            ? `Page ${viewing.page}: chapter ${viewing.chapter_number}, ${viewing.chapter_title}`
            : ''
        }
        wide
      >
        {viewing && (
          <PageImage
            basePath={`/school/library/textbooks/${textbookId}`}
            page={viewing.page}
            alt={`Page ${viewing.page}`}
          />
        )}
      </Dialog>
    </div>
  )
}

function Message({ message, textbookId }: { message: ChatMessage; textbookId: string }) {
  const [active, setActive] = useState<number | null>(null)
  const toggle = (n: number) => setActive((cur) => (cur === n ? null : n))
  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-lg bg-ink px-4 py-2.5 text-sm whitespace-pre-wrap text-white dark:text-paper">
          {message.content}
        </div>
      </div>
    )
  }
  return (
    <div className="max-w-[92%] rounded-lg border border-line bg-surface px-4 py-3 text-sm">
      <Answer
        text={message.content}
        cited={new Set(message.citations.map((c) => c.n))}
        onCite={toggle}
        active={active}
      />
      <Sources
        citations={message.citations}
        active={active}
        onToggle={toggle}
        textbookId={textbookId}
      />
    </div>
  )
}

// ------------------------------------------------------------------ a conversation

function Conversation({ threadId, onDeleted }: { threadId: string; onDeleted: () => void }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [text, setText] = useState('')
  const [pending, setPending] = useState<string | null>(null) // the question being answered
  const [written, setWritten] = useState('') // the answer so far, as it streams in
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const stopper = useRef<AbortController | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const thread = useQuery({
    queryKey: ['thread', threadId],
    queryFn: () => api<ThreadDetail>(`/school/chat/threads/${threadId}`),
  })

  const remove = useMutation({
    mutationFn: () => api(`/school/chat/threads/${threadId}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['threads'] })
      toast('Conversation deleted.')
      onDeleted()
    },
    onError: (err) => toast(err.message, 'error'),
  })

  const count = thread.data?.messages.length ?? 0
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [count, pending, written])
  useEffect(() => () => stopper.current?.abort(), []) // stop streaming when leaving

  if (thread.isPending) return <Spinner />
  if (thread.isError) return <ErrorNote error={thread.error} />
  const t = thread.data
  const busy = pending !== null

  const send = async (content = text) => {
    const question = content.trim()
    if (question.length < 2 || busy) return
    setPending(question)
    setWritten('')
    setError(null)
    setText('')
    const controller = new AbortController()
    stopper.current = controller
    let finished = false
    try {
      await apiStream(
        `/school/chat/threads/${threadId}/messages/stream`,
        { content: question },
        (event) => {
          if (event.type === 'delta') setWritten((w) => w + String(event.text))
          if (event.type === 'error') throw new ApiError(502, String(event.message))
          if (event.type === 'done') {
            finished = true
            const exchange = event.exchange as Exchange
            queryClient.setQueryData<ThreadDetail>(['thread', threadId], (old) =>
              old
                ? { ...old, messages: [...old.messages, exchange.question, exchange.answer] }
                : old,
            )
            queryClient.invalidateQueries({ queryKey: ['threads'] })
          }
        },
        controller.signal,
      )
      if (!finished)
        throw new ApiError(502, 'The answer stopped before it finished. Please ask again.')
    } catch (err) {
      if (controller.signal.aborted) {
        setError('Stopped. Nothing was saved; ask again whenever you like.')
      } else {
        setError(err instanceof Error ? err.message : 'Could not get an answer.')
      }
      setText(question) // keep the question so it can be sent again
    } finally {
      setPending(null)
      setWritten('')
      stopper.current = null
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-3">
        <div className="min-w-0">
          <h2 className="truncate font-semibold" title={t.title}>
            {t.title}
          </h2>
          <p className="truncate text-xs text-muted" title={t.chapter_labels.join(', ')}>
            {t.textbook_title}:{' '}
            {t.chapter_labels.length ? t.chapter_labels.join(', ') : 'whole book'}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Delete conversation"
          onClick={() => setDeleting(true)}
          disabled={busy}
        >
          <Trash2 size={16} />
        </Button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {t.messages.length === 0 && !busy && (
          <div className="space-y-3">
            <p className="text-sm text-muted">
              Ask anything about {t.chapter_labels.length ? 'the chosen chapters' : 'this book'}:
              explanations, summaries, or questions for a test. Mention a chapter ("from chapter 2")
              to focus on it, and ask for "5 more" to continue.
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="rounded-full border border-field px-3 py-1.5 text-sm hover:border-ink hover:bg-ink-soft"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {t.messages.map((m) => (
          <Message key={m.id} message={m} textbookId={t.textbook_id} />
        ))}
        {busy && (
          <>
            <div className="flex justify-end">
              <div className="max-w-[85%] rounded-lg bg-ink px-4 py-2.5 text-sm whitespace-pre-wrap text-white dark:text-paper">
                {pending}
              </div>
            </div>
            <div
              className="max-w-[92%] rounded-lg border border-line bg-surface px-4 py-3 text-sm"
              aria-live="polite"
            >
              {written ? (
                // Sources are added when the answer is complete, so [n] marks are hidden until then.
                <Answer text={written} cited={new Set()} onCite={() => {}} active={null} />
              ) : (
                <span className="flex items-center gap-2 text-muted" role="status">
                  <LoaderCircle size={16} className="animate-spin text-ink" aria-hidden /> Looking
                  in the book...
                </span>
              )}
              <div className="mt-2 flex items-center gap-2 border-t border-line pt-2">
                {written && (
                  <LoaderCircle size={14} className="animate-spin text-muted" aria-hidden />
                )}
                <span className="text-xs text-muted">
                  {written ? 'Writing...' : 'Searching the chosen chapters'}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-auto"
                  onClick={() => stopper.current?.abort()}
                >
                  <Square size={12} aria-hidden /> Stop
                </Button>
              </div>
            </div>
          </>
        )}
        {error && (
          <p className="rounded-md bg-mark-soft px-3 py-2 text-sm text-mark" role="alert">
            {error}
          </p>
        )}
        <div ref={end} />
      </div>

      <form
        className="flex items-end gap-2 border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
      >
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              send()
            }
          }}
          rows={2}
          maxLength={2000}
          placeholder="Ask about the book... (Enter to send, Shift+Enter for a new line)"
          aria-label="Your question"
          className="max-h-40 min-h-11 flex-1 resize-y rounded-md border border-field bg-surface px-3 py-2 text-sm shadow-[inset_0_1px_2px_rgb(16_24_40/0.06)] focus:border-ink focus:ring-2 focus:ring-ink/20 focus:outline-none"
        />
        <Button type="submit" disabled={text.trim().length < 2 || busy} aria-label="Send question">
          <Send size={16} aria-hidden />
        </Button>
      </form>

      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        title="Delete this conversation?"
        message="The questions and answers are removed. This can't be undone."
        confirmLabel="Delete"
        danger
        busy={remove.isPending}
        onConfirm={() => remove.mutate()}
      />
    </div>
  )
}

// ------------------------------------------------------------------ the page

export function AssistantPage() {
  const [params, setParams] = useSearchParams()
  const selected = params.get('c')
  const [page, setPage] = useState(1)
  const threads = useQuery({
    queryKey: ['threads', page],
    queryFn: () => api<Page<Thread>>(`/school/chat/threads?page=${page}&page_size=15`),
  })
  const select = (id: string | null) =>
    setParams((p) => {
      if (id) p.set('c', id)
      else p.delete('c')
      return p
    })

  return (
    <>
      <PageHeader title="Book assistant">
        Ask questions about the textbooks for your subjects. Answers come only from the book, with
        chapter and page sources.
      </PageHeader>
      <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
        <Panel className={cn('flex flex-col', selected && 'hidden lg:flex')}>
          <div className="border-b border-line p-3">
            <Button className="w-full" onClick={() => select(null)}>
              <Plus size={16} aria-hidden /> New conversation
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {threads.isPending ? (
              <Spinner />
            ) : threads.isError ? (
              <ErrorNote error={threads.error} />
            ) : threads.data.items.length === 0 ? (
              <p className="p-4 text-sm text-muted">Your conversations will appear here.</p>
            ) : (
              <ul>
                {threads.data.items.map((t) => (
                  <li key={t.id}>
                    <button
                      onClick={() => select(t.id)}
                      className={cn(
                        'w-full border-b border-line px-4 py-3 text-left hover:bg-ink-soft',
                        t.id === selected && 'bg-ink-soft',
                      )}
                    >
                      <span className="block truncate text-sm font-medium" title={t.title}>
                        {t.title}
                      </span>
                      <span className="block truncate text-xs text-muted" title={t.textbook_title}>
                        {t.textbook_title}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {threads.data && threads.data.pages > 1 && (
            <div className="flex items-center justify-between border-t border-line p-2 text-xs text-muted">
              <Button
                variant="ghost"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Newer
              </Button>
              Page {threads.data.page} of {threads.data.pages}
              <Button
                variant="ghost"
                size="sm"
                disabled={page >= threads.data.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Older
              </Button>
            </div>
          )}
        </Panel>

        <Panel className="flex h-[calc(100vh-15rem)] min-h-[32rem] flex-col overflow-hidden">
          {selected ? (
            <>
              <button
                className="border-b border-line px-5 py-2 text-left text-sm text-ink lg:hidden"
                onClick={() => select(null)}
              >
                ‹ All conversations
              </button>
              {/* key: switching conversation starts a fresh view */}
              <Conversation key={selected} threadId={selected} onDeleted={() => select(null)} />
            </>
          ) : (
            <div className="overflow-y-auto">
              <NewConversation onStarted={(t) => select(t.id)} />
            </div>
          )}
        </Panel>
      </div>
    </>
  )
}
