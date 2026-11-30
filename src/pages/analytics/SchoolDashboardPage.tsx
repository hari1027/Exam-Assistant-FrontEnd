import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'

import {
  BandsChart,
  ChartPanel,
  CompareChart,
  ResultBadge,
  StatCard,
} from '@/components/analytics/Bits'
import { PageHeader } from '@/components/layout/PageHeader'
import { Field, Select } from '@/components/ui/field'
import { EmptyState, ErrorNote, Panel, Spinner, Table, Td, Th } from '@/components/ui/misc'
import { type Options, type SchoolDashboard, pct } from '@/lib/analytics'
import { api } from '@/lib/api'

/** The principal's dashboard: one exam, all standards or one. */
export function SchoolDashboardPage() {
  const options = useQuery({
    queryKey: ['analytics', 'options'],
    queryFn: () => api<Options>('/school/analytics/options'),
  })
  const [examType, setExamType] = useState('')
  const [standard, setStandard] = useState('')
  const chosenType = examType || options.data?.exam_types[0]?.value || ''
  const dashboard = useQuery({
    queryKey: ['analytics', 'school', chosenType, standard],
    queryFn: () =>
      api<SchoolDashboard>(
        `/school/analytics/school?exam_type=${chosenType}` +
          (standard ? `&standard=${standard}` : ''),
      ),
    enabled: !!chosenType,
  })

  if (options.isPending) return <Spinner />
  if (options.isError) return <ErrorNote error={options.error} />
  if (!options.data.exam_types.length)
    return (
      <div>
        <PageHeader title="Analytics" />
        <Panel>
          <EmptyState title="No exams yet">
            Results appear here once exams are scheduled and teachers enter marks.
          </EmptyState>
        </Panel>
      </div>
    )

  const d = dashboard.data
  return (
    <div>
      <PageHeader title="Analytics">
        <span className="text-sm text-muted">{options.data.year}</span>
      </PageHeader>
      <div className="mb-4 grid max-w-xl gap-3 sm:grid-cols-2">
        <Field label="Exam" htmlFor="an-exam">
          <Select id="an-exam" value={chosenType} onChange={(e) => setExamType(e.target.value)}>
            {options.data.exam_types.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Standard" htmlFor="an-std">
          <Select id="an-std" value={standard} onChange={(e) => setStandard(e.target.value)}>
            <option value="">All standards</option>
            {options.data.standards.map((s) => (
              <option key={s} value={s}>
                Standard {s}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {dashboard.isPending ? (
        <Spinner />
      ) : dashboard.isError ? (
        <ErrorNote error={dashboard.error} />
      ) : d ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="Students" value={d.cards.students} />
            <StatCard label="Marks entered" value={pct(d.cards.entered_percent)} />
            <StatCard
              label="Pass %"
              value={pct(d.cards.pass_percent)}
              hint={`Pass mark ${options.data.pass_percent} %`}
            />
            <StatCard label="Average" value={pct(d.cards.average_percent)} />
            <StatCard label="Absent" value={d.cards.absent} hint="Subject entries" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ChartPanel title="By class">
              <CompareChart data={d.by_class.map((c) => ({ ...c, name: c.class }))} />
            </ChartPanel>
            <ChartPanel title="By subject">
              <CompareChart
                data={d.by_subject.map((s) => ({
                  ...s,
                  name: standard ? s.subject : `${s.subject} (${s.standard})`,
                }))}
              />
            </ChartPanel>
            <ChartPanel title="Grade bands (all marks)">
              <BandsChart bands={d.bands} />
            </ChartPanel>
            <Panel className="p-4">
              <p className="mb-2 text-sm font-medium">Classes</p>
              <Table>
                <thead>
                  <tr>
                    <Th>Class</Th>
                    <Th>Entered</Th>
                    <Th>Pass %</Th>
                    <Th>Average</Th>
                    <Th />
                  </tr>
                </thead>
                <tbody>
                  {d.by_class.map((c) => (
                    <tr key={c.class}>
                      <Td>{c.class}</Td>
                      <Td>
                        {c.entered} / {c.students}
                      </Td>
                      <Td>{pct(c.pass_percent)}</Td>
                      <Td>{pct(c.average_percent)}</Td>
                      <Td>
                        <ClassLink label={c.class} />
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Panel>
          </div>

          {d.pending.length > 0 && (
            <Panel className="p-4">
              <p className="mb-2 text-sm font-medium">
                Marks still to enter ({d.pending.length} class-subjects)
              </p>
              <Table>
                <thead>
                  <tr>
                    <Th>Class</Th>
                    <Th>Subject</Th>
                    <Th>Teacher</Th>
                    <Th>Entered</Th>
                  </tr>
                </thead>
                <tbody>
                  {d.pending.map((p) => (
                    <tr key={`${p.class}-${p.subject}`}>
                      <Td>{p.class}</Td>
                      <Td>{p.subject}</Td>
                      <Td>{p.teacher}</Td>
                      <Td>
                        {p.entered} / {p.students}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Panel>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <StudentsPanel
              title="Top 10"
              rows={d.top}
              empty="Ranks appear when all marks are in."
            />
            <StudentsPanel
              title={`Students needing support (${d.support.length})`}
              rows={d.support}
              empty="No student has failed a subject."
              showReason
            />
          </div>
        </div>
      ) : null}
    </div>
  )
}

/** A class's results page, found by its label (e.g. "7-A"). */
function ClassLink({ label }: { label: string }) {
  const classes = useQuery({
    queryKey: ['analytics', 'my-classes'],
    queryFn: () => api<{ section_id: string; class: string }[]>('/school/analytics/my-classes'),
  })
  const found = classes.data?.find((c) => c.class === label)
  return found ? (
    <Link className="text-sm text-ink hover:underline" to={`/school/results/${found.section_id}`}>
      Results
    </Link>
  ) : null
}

function StudentsPanel({
  title,
  rows,
  empty,
  showReason,
}: {
  title: string
  rows: SchoolDashboard['top']
  empty: string
  showReason?: boolean
}) {
  return (
    <Panel className="p-4">
      <p className="mb-2 text-sm font-medium">{title}</p>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">{empty}</p>
      ) : (
        <div className="max-h-96 overflow-auto">
          <Table>
            <thead>
              <tr>
                <Th>Student</Th>
                <Th>Class</Th>
                <Th>%</Th>
                <Th>{showReason ? 'Subjects' : 'Result'}</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.student_id}>
                  <Td>
                    {r.full_name}
                    <span className="block text-xs text-muted">Roll {r.roll_number}</span>
                  </Td>
                  <Td>{r.class}</Td>
                  <Td>{pct(r.percent)}</Td>
                  <Td>
                    {showReason ? r.failed_subjects.join(', ') : <ResultBadge result={r.result} />}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </Panel>
  )
}
