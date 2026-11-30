import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, Eye, EyeOff, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { Downloads, Issues, MixSummary, StatusBadge } from '@/components/papers/PaperBits'
import { PaperView } from '@/components/papers/PaperView'
import { Button } from '@/components/ui/button'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { ErrorNote, Panel, Spinner } from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import type { Paper } from '@/lib/types'

export function PaperReviewPage() {
  const { paperId = '' } = useParams()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [showAnswers, setShowAnswers] = useState(true)
  const [approving, setApproving] = useState(false)
  const [returning, setReturning] = useState(false)
  const [comment, setComment] = useState('')
  const paper = useQuery({
    queryKey: ['paper', paperId],
    queryFn: () => api<Paper>(`/school/papers/${paperId}`),
  })
  const decide = useMutation({
    mutationFn: (kind: 'approve' | 'return') =>
      api<Paper>(`/school/papers/${paperId}/${kind}`, {
        method: 'POST',
        json: kind === 'return' ? { comment } : undefined,
      }),
    onSuccess: async (p, kind) => {
      queryClient.setQueryData(['paper', paperId], p)
      await queryClient.invalidateQueries({ queryKey: ['papers'] })
      setApproving(false)
      setReturning(false)
      toast(
        kind === 'approve'
          ? 'Paper approved. It can now be downloaded.'
          : 'Paper returned to the setter with your comments.',
      )
    },
    onError: (err) => toast(err.message, 'error'),
  })

  if (paper.isPending) return <Spinner />
  if (paper.isError) return <ErrorNote error={paper.error} />
  const p = paper.data

  return (
    <>
      <Link
        to="/school/approvals"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft size={14} aria-hidden /> Approvals
      </Link>
      <PageHeader title={p.title}>
        <span className="flex flex-wrap items-center gap-3">
          <StatusBadge status={p.status} />
          <span className="text-sm text-muted">Prepared by {p.setter_name ?? 'unknown'}</span>
          <MixSummary paper={p} />
        </span>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => setShowAnswers((s) => !s)}>
          {showAnswers ? <EyeOff size={14} aria-hidden /> : <Eye size={14} aria-hidden />}{' '}
          {showAnswers ? 'Hide answers' : 'Show answers'}
        </Button>
        {p.can_review && (
          <>
            <Button size="sm" onClick={() => setApproving(true)}>
              <Check size={14} aria-hidden /> Approve
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setComment('')
                setReturning(true)
              }}
            >
              <Undo2 size={14} aria-hidden /> Return with comments
            </Button>
          </>
        )}
        <div className="ml-auto">
          <Downloads paper={p} />
        </div>
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_22rem]">
        <Panel className="p-5">
          <PaperView paper={p} showAnswers={showAnswers} />
        </Panel>
        <Panel className="h-fit p-4">
          <h2 className="mb-2 font-semibold">Checks</h2>
          <Issues paper={p} />
        </Panel>
      </div>
      <ConfirmDialog
        open={approving}
        onClose={() => setApproving(false)}
        title="Approve this paper?"
        message="It is locked against changes, and the setter and you can download it."
        confirmLabel="Approve"
        busy={decide.isPending}
        onConfirm={() => decide.mutate('approve')}
      />
      <Dialog
        open={returning}
        onClose={() => setReturning(false)}
        title="Return the paper with comments"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReturning(false)}>
              Cancel
            </Button>
            <Button onClick={() => decide.mutate('return')} disabled={comment.trim().length < 3}>
              Return to setter
            </Button>
          </>
        }
      >
        <label className="mb-1 block text-sm font-medium" htmlFor="rcomment">
          What should change?
        </label>
        <textarea
          id="rcomment"
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="For example: make Part VII harder, and question 12 is not in the portion."
          className="w-full rounded-md border border-field bg-surface px-3 py-2 text-sm focus:border-ink focus:outline-none"
        />
      </Dialog>
    </>
  )
}
