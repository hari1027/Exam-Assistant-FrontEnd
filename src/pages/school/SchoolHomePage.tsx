import { useQuery } from '@tanstack/react-query'
import { CircleCheck, Circle } from 'lucide-react'
import { Link } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { Panel, Spinner } from '@/components/ui/misc'
import { useSections, useSelectedYear, useSubjects } from '@/hooks/school'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import type { AssignmentGrid, Page, Teacher } from '@/lib/types'

type Step = { done: boolean; title: string; detail: string; to: string }

/** The year-start checklist: what's set up and what's next. */
export function SchoolHomePage() {
  const { me } = useAuth()
  const { years, year } = useSelectedYear()
  const sections = useSections(year?.id)
  const subjects = useSubjects()
  const teachers = useQuery({
    queryKey: ['teachers', 'active-count'],
    queryFn: () => api<Page<Teacher>>('/school/teachers?status=active&page_size=1'),
  })
  const grid = useQuery({
    queryKey: ['assignments', year?.id],
    queryFn: () => api<AssignmentGrid>(`/school/assignments?academic_year_id=${year!.id}`),
    enabled: !!year,
  })

  if (years.isPending) return <Spinner />
  const classCount = sections.data?.length ?? 0
  const students = sections.data?.reduce((n, s) => n + s.student_count, 0) ?? 0
  const withCt = sections.data?.filter((s) => s.class_teacher_id).length ?? 0
  const activeTeachers = teachers.data?.total ?? 0

  const steps: Step[] = [
    {
      done: !!year,
      title: 'Academic year',
      detail: year ? `${year.name} is the current year.` : 'Create the year, for example 2026-27.',
      to: '/school/years',
    },
    {
      done: classCount > 0,
      title: 'Classes',
      detail: classCount
        ? `${classCount} classes this year.`
        : 'Add the classes, for example 6-A, 6-B.',
      to: '/school/classes',
    },
    {
      done: (subjects.data?.length ?? 0) > 0,
      title: 'Subjects',
      detail: subjects.data?.length
        ? `${subjects.data.length} subjects across the standards.`
        : 'Add the Tamil Nadu subjects in one click.',
      to: '/school/subjects',
    },
    {
      done: activeTeachers > 0,
      title: 'Teachers',
      detail: activeTeachers
        ? `${activeTeachers} active teachers.`
        : 'Create a login for each teacher.',
      to: '/school/teachers',
    },
    {
      done: (grid.data?.assignments.length ?? 0) > 0,
      title: 'Subject teachers',
      detail: grid.data?.assignments.length
        ? `${grid.data.assignments.length} class subjects have a teacher.`
        : 'Choose who teaches each subject in each class.',
      to: '/school/assignments',
    },
    {
      done: classCount > 0 && withCt === classCount,
      title: 'Class teachers',
      detail: classCount
        ? `${withCt} of ${classCount} classes have a class teacher.`
        : 'Choose a class teacher for each class.',
      to: '/school/class-teachers',
    },
    {
      done: students > 0,
      title: 'Students',
      detail: students
        ? `${students} students. Class teachers can add their own students too.`
        : 'Add students and print parent login slips.',
      to: '/school/students',
    },
  ]
  const next = steps.find((s) => !s.done)

  return (
    <>
      <PageHeader title={me?.school_name ?? 'Your school'}>
        {next
          ? `Next step: ${next.title.toLowerCase()}.`
          : `Everything is set up for ${year?.name}.`}
      </PageHeader>
      <Panel className="max-w-2xl">
        <ol>
          {steps.map((step) => (
            <li key={step.title} className="border-b border-line last:border-0">
              <Link to={step.to} className="flex items-start gap-3 px-5 py-4 hover:bg-ink-soft">
                {step.done ? (
                  <CircleCheck size={20} className="mt-0.5 shrink-0 text-ok" aria-label="Done" />
                ) : (
                  <Circle size={20} className="mt-0.5 shrink-0 text-muted" aria-label="Not done" />
                )}
                <span>
                  <span className="block font-medium text-text">{step.title}</span>
                  <span className="block text-sm text-muted">{step.detail}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </Panel>
    </>
  )
}
