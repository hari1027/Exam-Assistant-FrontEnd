import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Download, FileText } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'

import {
  ChartPanel,
  CompareChart,
  ResultBadge,
  StatCard,
  TrendChart,
} from '@/components/analytics/Bits'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Field, Select } from '@/components/ui/field'
import { EmptyState, ErrorNote, Panel, Spinner, Table, Td, Th } from '@/components/ui/misc'
import { type ClassResults, type Trend, num, pct } from '@/lib/analytics'
import { api, downloadFile } from '@/lib/api'

type MyClass = { section_id: string; class: string }

/** The classes whose results this user may open (one class teacher: straight to it). */
export function ClassResultsListPage({ base }: { base: string }) {
  const classes = useQuery({
    queryKey: ['analytics', 'my-classes'],
    queryFn: () => api<MyClass[]>('/school/analytics/my-classes'),
  })
  if (classes.isPending) return <Spinner />
  if (classes.isError) return <ErrorNote error={classes.error} />
  if (classes.data.length === 1 && base.startsWith('/teacher'))
    return <Navigate to={`${base}/${classes.data[0].section_id}`} replace />
  return (
    <div>
      <PageHeader title="Class results" />
      {classes.data.length === 0 ? (
        <Panel>
          <EmptyState title="No class">
            Class results are for class teachers. Ask the principal to make you a class teacher.
          </EmptyState>
        </Panel>
      ) : (
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {classes.data.map((c) => (
            <Link
              key={c.section_id}
              to={`${base}/${c.section_id}`}
              className="rounded border border-line bg-surface px-4 py-3 font-medium hover:bg-ink-soft"
            >
              Class {c.class}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

/** One class's results for one exam: mark list, subject results, trend, downloads. */
export function ClassResultsPage({ base }: { base: string }) {
  const { sectionId = '' } = useParams()
  const [examType, setExamType] = useState('quarterly')
  const results = useQuery({
    queryKey: ['analytics', 'class', sectionId, examType],
    queryFn: () => api<ClassResults>(`/school/analytics/class/${sectionId}?exam_type=${examType}`),
  })
  const r = results.data
  const standard = r ? Number(r.class.split('-')[0]) : 0
  const trend = useQuery({
    queryKey: ['analytics', 'trend', sectionId],
    queryFn: () =>
      api<Trend>(`/school/analytics/trend?standard=${standard}&section_id=${sectionId}`),
    enabled: !!standard,
  })

  if (results.isPending) return <Spinner />
  if (results.isError) return <ErrorNote error={results.error} />
  const data = results.data
  // the exam chosen must be one this class has; else show the first one
  const types = data.exam_types
  if (types.length && !types.some((t) => t.value === examType)) {
    setExamType(types[0].value)
    return <Spinner />
  }
  const download = (path: string, name: string) =>
    downloadFile(`/school/analytics/class/${sectionId}/${path}`, {}, name)

  return (
    <div>
      <Link
        to={base}
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-text"
      >
        <ArrowLeft size={14} aria-hidden /> Class results
      </Link>
      <PageHeader title={`Class ${data.class} results`}>
        <span className="text-sm text-muted">{data.exam}</span>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Field label="Exam" htmlFor="cr-exam">
          <Select id="cr-exam" value={examType} onChange={(e) => setExamType(e.target.value)}>
            {types.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </Field>
        <Button
          variant="secondary"
          onClick={() => download(`excel?exam_type=${examType}`, `mark-list-${data.class}.xlsx`)}
        >
          <Download size={15} aria-hidden /> Mark list (Excel)
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            download(`report-cards?exam_type=${examType}`, `report-cards-${data.class}.pdf`)
          }
        >
          <FileText size={15} aria-hidden /> All report cards (PDF)
        </Button>
      </div>

      {!data.subjects.length ? (
        <Panel>
          <EmptyState title="No marks for this exam yet">
            Marks appear here as subject teachers enter them.
          </EmptyState>
        </Panel>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Students" value={data.rows.length} />
            <StatCard
              label="Marks entered"
              value={`${data.summary.entered} / ${data.summary.students}`}
            />
            <StatCard
              label="Pass %"
              value={pct(data.summary.pass_percent)}
              hint={`All subject marks, pass mark ${data.pass_percent} %`}
            />
            <StatCard label="Average" value={pct(data.summary.average_percent)} />
          </div>

          <Panel>
            <div className="overflow-x-auto">
              <Table>
                <thead>
                  <tr>
                    <Th>Roll</Th>
                    <Th>Student</Th>
                    {data.subjects.map((s) => (
                      <Th key={s.subject_id} className="text-right">
                        {s.subject}
                        <span className="block text-xs font-normal text-muted">
                          / {s.max_marks}
                        </span>
                      </Th>
                    ))}
                    <Th className="text-right">Total</Th>
                    <Th className="text-right">%</Th>
                    <Th className="text-right">Rank</Th>
                    <Th>Result</Th>
                    <Th />
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row) => (
                    <tr key={row.student_id}>
                      <Td>{row.roll_number}</Td>
                      <Td>{row.full_name}</Td>
                      {row.subjects.map((s) => (
                        <Td
                          key={s.subject_id}
                          className={`text-right ${s.passed === false ? 'text-mark' : ''}`}
                        >
                          {s.absent ? 'AB' : num(s.marks)}
                        </Td>
                      ))}
                      <Td className="text-right">
                        {num(row.total)} / {row.total_max}
                      </Td>
                      <Td className="text-right">{pct(row.percent)}</Td>
                      <Td className="text-right">{row.rank ?? '-'}</Td>
                      <Td>
                        <ResultBadge result={row.result} />
                      </Td>
                      <Td>
                        <button
                          type="button"
                          title="Download this student's report card"
                          aria-label={`Report card for ${row.full_name}`}
                          className="rounded p-1 text-muted hover:bg-ink-soft hover:text-text"
                          onClick={() =>
                            download(
                              `report-cards?exam_type=${examType}&student_id=${row.student_id}`,
                              `report-card-${row.roll_number}.pdf`,
                            )
                          }
                        >
                          <FileText size={14} aria-hidden />
                        </button>
                      </Td>
                    </tr>
                  ))}
                  <tr className="font-medium">
                    <Td />
                    <Td>Class average</Td>
                    {data.subjects.map((s) => (
                      <Td key={s.subject_id} className="text-right">
                        {pct(s.average_percent)}
                      </Td>
                    ))}
                    <Td />
                    <Td className="text-right">{pct(data.summary.average_percent)}</Td>
                    <Td />
                    <Td />
                    <Td />
                  </tr>
                </tbody>
              </Table>
            </div>
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <ChartPanel title="Subjects in this class">
              <CompareChart data={data.subjects.map((s) => ({ ...s, name: s.subject }))} />
            </ChartPanel>
            <ChartPanel title="Across the year's exams">
              {trend.data && trend.data.points.length > 1 ? (
                <TrendChart points={trend.data.points} />
              ) : (
                <p className="text-sm text-muted">The trend appears after the next exam.</p>
              )}
            </ChartPanel>
          </div>

          {data.support.length > 0 && (
            <Panel className="p-4">
              <p className="mb-2 text-sm font-medium">
                Students needing support ({data.support.length})
              </p>
              <ul className="space-y-1 text-sm">
                {data.support.map((s) => (
                  <li key={s.student_id}>
                    <span className="font-medium">{s.full_name}</span>{' '}
                    <span className="text-muted">(roll {s.roll_number})</span>: {s.reason}
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      )}
    </div>
  )
}
