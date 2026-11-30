import { useQuery } from '@tanstack/react-query'
import { ClipboardPen, Eye } from 'lucide-react'
import { Link } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { Badge, EmptyState, ErrorNote, Panel, Spinner, formatDate } from '@/components/ui/misc'
import { api } from '@/lib/api'
import type { MarkableExam } from '@/lib/marks'

/**
 * The exams to mark (teachers: their subject in their classes) or to view (the
 * principal: every exam), with each class's progress. `base` is the route prefix:
 * /teacher/marks or /school/marks.
 */
export function MarksListPage({ base }: { base: string }) {
  const exams = useQuery({
    queryKey: ['marks', 'exams'],
    queryFn: () => api<MarkableExam[]>('/school/marks/exams'),
  })
  const viewing = base.startsWith('/school')

  return (
    <div>
      <PageHeader title={viewing ? 'Marks' : 'Enter marks'} />
      <p className="-mt-2 mb-4 max-w-2xl text-sm text-muted">
        {viewing
          ? "Every class's marks for this year's exams. Marks are entered by each subject's teacher."
          : "Your subjects in the classes you teach (enter marks by hand or from an Excel sheet), and, if you are a class teacher, every subject's marks for your class to view."}
      </p>
      {exams.isPending ? (
        <Spinner />
      ) : exams.isError ? (
        <ErrorNote error={exams.error} />
      ) : exams.data.length === 0 ? (
        <Panel>
          <EmptyState title="No exams to show yet">
            {viewing
              ? 'Exams scheduled for this year appear here.'
              : 'Exams for the subjects and classes you teach appear here once the principal schedules them.'}
          </EmptyState>
        </Panel>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {exams.data.map((exam) => (
            <Panel key={exam.exam_id} className="p-4">
              <p className="font-medium">{exam.title}</p>
              <p className="mt-0.5 text-sm text-muted">
                {exam.exam_date ? formatDate(exam.exam_date) : 'Date not set'}
                {' · '}
                {exam.max_marks ? `${exam.max_marks} marks` : 'Maximum marks not set'}
              </p>
              <ul className="mt-3 space-y-1.5">
                {exam.sections.map((s) => {
                  const done = s.students > 0 && s.entered >= s.students
                  return (
                    <li key={s.section_id}>
                      <Link
                        to={`${base}/${exam.exam_id}/${s.section_id}`}
                        className="flex items-center justify-between rounded border border-line px-3 py-2 text-sm hover:bg-ink-soft"
                      >
                        <span className="flex items-center gap-2 font-medium">
                          {s.can_edit ? (
                            <ClipboardPen size={14} aria-hidden />
                          ) : (
                            <Eye size={14} aria-hidden />
                          )}
                          Class {s.label}
                        </span>
                        <span className="flex items-center gap-2">
                          <span className="text-muted">
                            {s.entered} of {s.students} entered
                          </span>
                          {done ? <Badge tone="ok">Done</Badge> : null}
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </Panel>
          ))}
        </div>
      )}
    </div>
  )
}
