import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Save } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { NeedsYear } from '@/components/school/NeedsYear'
import { YearSelect } from '@/components/school/YearSelect'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/field'
import { EmptyState, ErrorNote, Panel, Spinner, Toolbar } from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { useSelectedYear } from '@/hooks/school'
import { api } from '@/lib/api'
import type { AssignmentGrid } from '@/lib/types'
import { cn } from '@/lib/utils'

const key = (sectionId: string, subjectId: string) => `${sectionId}|${subjectId}`

/** The year-start grid: for every class, who teaches each subject. */
export function AssignmentsPage() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const { years, year, setYear } = useSelectedYear()
  const grid = useQuery({
    queryKey: ['assignments', year?.id],
    queryFn: () => api<AssignmentGrid>(`/school/assignments?academic_year_id=${year!.id}`),
    enabled: !!year,
  })
  const [chosenStandard, setStandard] = useState<number | null>(null)
  const [changes, setChanges] = useState<Record<string, string | null>>({})

  const saved = useMemo(() => {
    const map: Record<string, string> = {}
    grid.data?.assignments.forEach((a) => {
      if (a.teacher_id) map[key(a.section_id, a.subject_id)] = a.teacher_id
    })
    return map
  }, [grid.data])

  const standards = useMemo(
    () => [...new Set(grid.data?.sections.map((s) => s.standard))].sort((a, b) => a - b),
    [grid.data],
  )
  const standard = chosenStandard ?? standards[0] ?? null

  const save = useMutation({
    mutationFn: () =>
      api<AssignmentGrid>(`/school/assignments?academic_year_id=${year!.id}`, {
        method: 'PUT',
        json: {
          items: Object.entries(changes).map(([k, teacher_id]) => {
            const [section_id, subject_id] = k.split('|')
            return { section_id, subject_id, teacher_id }
          }),
        },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries()
      setChanges({})
      toast('Subject teachers saved.')
    },
    onError: (err) => toast(err.message, 'error'),
  })

  if (years.isPending) return <Spinner />
  if (!year)
    return (
      <>
        <PageHeader title="Subject teachers" />
        <NeedsYear />
      </>
    )

  const sections = grid.data?.sections.filter((s) => s.standard === standard) ?? []
  const subjects = grid.data?.subjects.filter((s) => s.standard === standard) ?? []
  const pending = Object.keys(changes).length

  return (
    <>
      <PageHeader title="Subject teachers">
        Choose who teaches each subject in each class for {year.name}. Teachers see their subjects
        as soon as you save.
      </PageHeader>
      <Toolbar>
        <YearSelect
          years={years.data ?? []}
          value={year.id}
          onChange={(id) => {
            setChanges({})
            setYear(id)
          }}
        />
        <div className="ml-auto flex items-center gap-3">
          {pending > 0 && (
            <span className="text-sm text-muted">
              {pending} unsaved {pending === 1 ? 'change' : 'changes'}
            </span>
          )}
          <Button onClick={() => save.mutate()} disabled={!pending || save.isPending}>
            <Save size={16} aria-hidden /> Save
          </Button>
        </div>
      </Toolbar>

      {grid.isPending ? (
        <Spinner />
      ) : grid.isError ? (
        <ErrorNote error={grid.error} />
      ) : !grid.data.sections.length || !grid.data.teachers.length ? (
        <Panel>
          <EmptyState title="Classes and teachers come first">
            This grid needs{' '}
            <Link className="text-ink underline" to="/school/classes">
              classes
            </Link>
            ,{' '}
            <Link className="text-ink underline" to="/school/subjects">
              subjects
            </Link>{' '}
            and{' '}
            <Link className="text-ink underline" to="/school/teachers">
              teachers
            </Link>
            .
          </EmptyState>
        </Panel>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap gap-1" role="tablist" aria-label="Standard">
            {standards.map((std) => (
              <button
                key={std}
                role="tab"
                aria-selected={std === standard}
                onClick={() => setStandard(std)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-sm font-medium',
                  std === standard
                    ? 'bg-ink text-white dark:text-paper'
                    : 'bg-surface text-muted hover:bg-ink-soft',
                )}
              >
                Std {std}
              </button>
            ))}
          </div>
          <Panel>
            {subjects.length === 0 ? (
              <EmptyState title={`No subjects for Standard ${standard}`}>
                Add them on the Subjects page.
              </EmptyState>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr>
                      <th className="sticky left-0 border-b border-line bg-surface px-4 py-2.5 text-left text-xs font-semibold text-muted">
                        Class
                      </th>
                      {subjects.map((sub) => (
                        <th
                          key={sub.id}
                          className="min-w-44 border-b border-line px-3 py-2.5 text-left text-xs font-semibold text-muted"
                        >
                          {sub.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sections.map((sec) => (
                      <tr key={sec.id}>
                        <td className="sticky left-0 border-b border-line bg-surface px-4 py-2 font-medium">
                          {sec.label}
                        </td>
                        {subjects.map((sub) => {
                          const k = key(sec.id, sub.id)
                          const value = k in changes ? changes[k] : (saved[k] ?? null)
                          const dirty = k in changes
                          return (
                            <td key={sub.id} className="border-b border-line px-3 py-2">
                              <Select
                                aria-label={`${sec.label} ${sub.name}`}
                                value={value ?? ''}
                                className={cn(
                                  'h-9',
                                  dirty && 'border-ink bg-ink-soft',
                                  !value && 'text-muted',
                                )}
                                onChange={(e) => {
                                  const next = e.target.value || null
                                  setChanges((c) => {
                                    const copy = { ...c }
                                    if ((saved[k] ?? null) === next) delete copy[k]
                                    else copy[k] = next
                                    return copy
                                  })
                                }}
                              >
                                <option value="">Not assigned</option>
                                {grid.data.teachers.map((t) => (
                                  <option key={t.id} value={t.id}>
                                    {t.full_name}
                                  </option>
                                ))}
                              </Select>
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}
    </>
  )
}
