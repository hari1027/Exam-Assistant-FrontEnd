import { useQuery } from '@tanstack/react-query'
import { FileText } from 'lucide-react'
import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { ResultBadge, StatCard } from '@/components/analytics/Bits'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { EmptyState, ErrorNote, Panel, Spinner, Table, Td, Th } from '@/components/ui/misc'
import { type ChildResults, num, pct } from '@/lib/analytics'
import { api, downloadFile } from '@/lib/api'
import { useAuth } from '@/lib/auth'

/** The parent's view: their child's results in each exam, with class averages and rank. */
export function ParentHomePage() {
  const { me } = useAuth()
  const results = useQuery({
    queryKey: ['analytics', 'my-child'],
    queryFn: () => api<ChildResults>('/school/analytics/my-child'),
  })
  const [chosen, setChosen] = useState<string | null>(null)

  if (results.isPending) return <Spinner />
  if (results.isError) return <ErrorNote error={results.error} />
  const { student, exams } = results.data
  const exam = exams.find((e) => e.exam_type === chosen) ?? exams[exams.length - 1]

  return (
    <div>
      <PageHeader title={student.full_name}>
        <span className="text-sm text-muted">
          Class {student.class} · Roll {student.roll_number} · {me?.school_name}
        </span>
      </PageHeader>

      {!exam ? (
        <Panel className="max-w-xl">
          <EmptyState title="Results will appear here">
            After each exam is marked, you will see your child's marks, rank and how the class did.
          </EmptyState>
        </Panel>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Exams">
            {exams.map((e) => (
              <button
                key={e.exam_type}
                type="button"
                role="tab"
                aria-selected={e.exam_type === exam.exam_type}
                onClick={() => setChosen(e.exam_type)}
                className={`rounded-full border px-3 py-1 text-sm ${
                  e.exam_type === exam.exam_type
                    ? 'border-ink bg-ink text-white dark:text-paper'
                    : 'border-line hover:bg-ink-soft'
                }`}
              >
                {e.exam}
              </button>
            ))}
            <Button
              variant="secondary"
              size="sm"
              className="ml-auto"
              onClick={() =>
                downloadFile(
                  `/school/analytics/my-child/report-card?exam_type=${exam.exam_type}`,
                  {},
                  `report-card-${exam.exam_type}.pdf`,
                )
              }
            >
              <FileText size={14} aria-hidden /> Download report card
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total" value={`${num(exam.total)} / ${exam.total_max}`} />
            <StatCard label="Percentage" value={pct(exam.percent)} />
            <StatCard
              label="Rank in class"
              value={exam.rank ? `${exam.rank} of ${exam.class_size}` : '-'}
              hint={exam.rank ? undefined : 'After all marks are entered'}
            />
            <StatCard label="Result" value={<ResultBadge result={exam.result} />} />
          </div>

          <Panel>
            <Table>
              <thead>
                <tr>
                  <Th>Subject</Th>
                  <Th className="text-right">Marks</Th>
                  <Th className="text-right">%</Th>
                  <Th className="text-right">Class average</Th>
                  <Th>Result</Th>
                </tr>
              </thead>
              <tbody>
                {exam.subjects.map((s) => (
                  <tr key={s.subject}>
                    <Td>{s.subject}</Td>
                    <Td className="text-right">
                      {s.absent ? 'AB' : s.entered ? `${num(s.marks)} / ${s.max_marks}` : 'Not yet'}
                    </Td>
                    <Td className="text-right">{pct(s.percent)}</Td>
                    <Td className="text-right">
                      {s.class_average === null ? '-' : `${num(s.class_average)} / ${s.max_marks}`}
                    </Td>
                    <Td>
                      {s.absent ? (
                        <ResultBadge result="Absent" />
                      ) : s.passed === null ? (
                        '-'
                      ) : (
                        <ResultBadge result={s.passed ? 'Pass' : 'Fail'} />
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel className="p-4">
              <p className="mb-2 text-sm font-medium">Compared with the class average (%)</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={exam.subjects.map((s) => ({
                      name: s.subject,
                      child: s.percent,
                      klass:
                        s.class_average === null
                          ? null
                          : Math.round((1000 * s.class_average) / s.max_marks) / 10,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="name" fontSize={12} />
                    <YAxis domain={[0, 100]} unit="%" fontSize={12} />
                    <Tooltip formatter={(v) => `${v} %`} />
                    <Legend />
                    <Bar dataKey="child" name={student.full_name} fill="#3b82f6" />
                    <Bar dataKey="klass" name="Class average" fill="#94a3b8" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
            <Panel className="p-4">
              <p className="mb-2 text-sm font-medium">Across the year's exams (%)</p>
              <div className="h-64">
                {exams.length > 1 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={exams.map((e) => ({ name: e.exam, percent: e.percent }))}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="name" fontSize={12} />
                      <YAxis domain={[0, 100]} unit="%" fontSize={12} />
                      <Tooltip formatter={(v) => `${v} %`} />
                      <Line dataKey="percent" name="Percentage" stroke="#3b82f6" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-sm text-muted">This appears after the next exam.</p>
                )}
              </div>
            </Panel>
          </div>
        </div>
      )}
    </div>
  )
}
