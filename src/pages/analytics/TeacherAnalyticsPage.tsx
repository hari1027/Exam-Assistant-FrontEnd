import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import {
  BandsChart,
  ChartPanel,
  CompareChart,
  StatCard,
  TrendChart,
} from '@/components/analytics/Bits'
import { PageHeader } from '@/components/layout/PageHeader'
import { Field, Select } from '@/components/ui/field'
import { EmptyState, ErrorNote, Panel, Spinner } from '@/components/ui/misc'
import { type Options, type TeacherDashboard, type Trend, num, pct } from '@/lib/analytics'
import { api } from '@/lib/api'

/** A subject teacher's results: each class they teach a subject in. */
export function TeacherAnalyticsPage() {
  const options = useQuery({
    queryKey: ['analytics', 'options'],
    queryFn: () => api<Options>('/school/analytics/options'),
  })
  const [examType, setExamType] = useState('')
  const chosen = examType || options.data?.exam_types[0]?.value || ''
  const dash = useQuery({
    queryKey: ['analytics', 'teacher', chosen],
    queryFn: () => api<TeacherDashboard>(`/school/analytics/teacher?exam_type=${chosen}`),
    enabled: !!chosen,
  })

  if (options.isPending) return <Spinner />
  if (options.isError) return <ErrorNote error={options.error} />
  const classes = dash.data?.classes ?? []
  const subjects = [...new Set(classes.map((c) => c.subject))]

  return (
    <div>
      <PageHeader title="My results" />
      <div className="mb-4 max-w-xs">
        <Field label="Exam" htmlFor="ta-exam">
          <Select id="ta-exam" value={chosen} onChange={(e) => setExamType(e.target.value)}>
            {options.data.exam_types.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      {dash.isPending && chosen ? (
        <Spinner />
      ) : dash.isError ? (
        <ErrorNote error={dash.error} />
      ) : !classes.length ? (
        <Panel>
          <EmptyState title="No results yet">
            Results for the subjects you teach appear here once marks are entered.
          </EmptyState>
        </Panel>
      ) : (
        <div className="space-y-6">
          {subjects.map((subject) => {
            const mine = classes.filter((c) => c.subject === subject)
            return (
              <section key={subject} className="space-y-3">
                <h2 className="text-lg font-semibold">{subject}</h2>
                {mine.length > 1 && (
                  <ChartPanel title="Your classes compared">
                    <CompareChart data={mine.map((c) => ({ ...c, name: c.class }))} />
                  </ChartPanel>
                )}
                {mine.map((c) => (
                  <Panel key={c.section_id} className="space-y-3 p-4">
                    <p className="font-medium">
                      Class {c.class} · out of {c.max_marks}
                    </p>
                    <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                      <StatCard label="Entered" value={`${c.entered} / ${c.students}`} />
                      <StatCard label="Pass %" value={pct(c.pass_percent)} />
                      <StatCard label="Average" value={pct(c.average_percent)} />
                      <StatCard label="Highest" value={num(c.highest)} />
                      <StatCard label="Lowest" value={num(c.lowest)} />
                      <StatCard label="Absent" value={c.absent} />
                    </div>
                    <div className="grid gap-4 lg:grid-cols-2">
                      <ChartPanel title="Grade bands">
                        <BandsChart bands={c.bands} />
                      </ChartPanel>
                      <ClassTrend
                        standard={c.standard}
                        sectionId={c.section_id}
                        subjectId={c.subject_id}
                      />
                    </div>
                    {c.failed_students.length > 0 && (
                      <div className="text-sm">
                        <p className="font-medium">Failed or absent ({c.failed_students.length})</p>
                        <p className="text-muted">
                          {c.failed_students
                            .map(
                              (f) =>
                                `${f.full_name} (roll ${f.roll_number}): ${f.absent ? 'Absent' : num(f.marks)}`,
                            )
                            .join(' · ')}
                        </p>
                      </div>
                    )}
                  </Panel>
                ))}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}

function ClassTrend({
  standard,
  sectionId,
  subjectId,
}: {
  standard: number
  sectionId: string
  subjectId: string
}) {
  const trend = useQuery({
    queryKey: ['analytics', 'trend', sectionId, subjectId],
    queryFn: () =>
      api<Trend>(
        `/school/analytics/trend?standard=${standard}&section_id=${sectionId}&subject_id=${subjectId}`,
      ),
  })
  return (
    <ChartPanel title="Across the year's exams">
      {trend.data && trend.data.points.length > 1 ? (
        <TrendChart points={trend.data.points} />
      ) : (
        <p className="text-sm text-muted">The trend appears after the next exam.</p>
      )}
    </ChartPanel>
  )
}
