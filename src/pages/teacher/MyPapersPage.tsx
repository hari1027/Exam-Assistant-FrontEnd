import { useMutation, useQuery } from '@tanstack/react-query'
import { Wand2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { StatusBadge } from '@/components/papers/PaperBits'
import { Button } from '@/components/ui/button'
import { EmptyState, ErrorNote, Panel, Spinner, Table, Td, Th } from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import type { MyExam, Paper } from '@/lib/types'

export function MyPapersPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const exams = useQuery({
    queryKey: ['my-papers'],
    queryFn: () => api<MyExam[]>('/school/my-papers'),
  })
  const start = useMutation({
    mutationFn: (examId: string) => api<Paper>(`/school/exams/${examId}/paper`, { method: 'POST' }),
    onSuccess: (p) => navigate(`/teacher/papers/${p.id}`),
    onError: (err) => toast(err.message, 'error'),
  })

  return (
    <>
      <PageHeader title="Question papers">
        Exams where the principal chose you to prepare the paper. The AI writes a first draft from
        the textbook; you then change it until it's right, and submit it for approval.
      </PageHeader>
      <Panel>
        {exams.isPending ? (
          <Spinner />
        ) : exams.isError ? (
          <ErrorNote error={exams.error} />
        ) : exams.data.length === 0 ? (
          <EmptyState title="No papers to prepare">
            When the principal names you as paper setter for an exam, it appears here.
          </EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Exam</Th>
                <Th className="w-32">Date</Th>
                <Th className="w-48">Status</Th>
                <Th className="w-48 text-right">Action</Th>
              </tr>
            </thead>
            <tbody>
              {exams.data.map((e) => (
                <tr key={e.exam_id}>
                  <Td className="font-medium">{e.title}</Td>
                  <Td className="text-muted">
                    {e.exam_date
                      ? new Date(e.exam_date).toLocaleDateString('en-IN', { dateStyle: 'medium' })
                      : '-'}
                  </Td>
                  <Td>
                    <StatusBadge status={e.status} />
                  </Td>
                  <Td className="text-right">
                    {e.paper_id ? (
                      <Link
                        to={`/teacher/papers/${e.paper_id}`}
                        className="font-medium text-ink underline underline-offset-4"
                      >
                        Open paper
                      </Link>
                    ) : e.ready_to_generate ? (
                      <Button
                        size="sm"
                        onClick={() => start.mutate(e.exam_id)}
                        disabled={start.isPending}
                      >
                        <Wand2 size={14} aria-hidden /> Prepare paper
                      </Button>
                    ) : (
                      <span className="text-sm text-muted">
                        Waiting for the principal to set {e.missing}
                      </span>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>
    </>
  )
}
