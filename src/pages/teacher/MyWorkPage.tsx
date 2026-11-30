import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { EmptyState, ErrorNote, Panel, Spinner } from '@/components/ui/misc'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import type { MyWork } from '@/lib/types'

export function MyWorkPage() {
  const { me } = useAuth()
  const work = useQuery({ queryKey: ['my-work'], queryFn: () => api<MyWork>('/school/my-work') })

  return (
    <>
      <PageHeader title={`Welcome, ${me?.full_name ?? ''}`}>
        {work.data?.academic_year
          ? `Your classes for ${work.data.academic_year.name}.`
          : 'Your classes and subjects.'}
      </PageHeader>
      {work.isPending ? (
        <Spinner />
      ) : work.isError ? (
        <ErrorNote error={work.error} />
      ) : (
        <div className="grid max-w-4xl gap-4 md:grid-cols-[1fr_18rem]">
          <Panel>
            <h2 className="border-b border-line px-5 py-3 font-semibold">Subjects you teach</h2>
            {work.data.teaching.length === 0 ? (
              <EmptyState title="No subjects yet">
                Your school admin assigns subjects at the start of the year.
              </EmptyState>
            ) : (
              <ul>
                {work.data.teaching.map((t) => (
                  <li
                    key={`${t.section_id}-${t.subject_id}`}
                    className="border-b border-line last:border-0"
                  >
                    <Link
                      to={`/teacher/classes/${t.section_id}`}
                      className="flex items-center justify-between px-5 py-3 hover:bg-ink-soft"
                    >
                      <span className="font-medium">{t.subject_name}</span>
                      <span className="text-sm text-muted">Class {t.section_label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel className="h-fit p-5">
            <h2 className="font-semibold">Class teacher</h2>
            {work.data.class_teacher_of ? (
              <>
                <p className="mt-1 text-sm text-muted">
                  You are class teacher of {work.data.class_teacher_of.label}.
                </p>
                <Link
                  to="/teacher/class"
                  className="mt-3 inline-block text-sm font-medium text-ink underline underline-offset-4"
                >
                  Manage students and parent logins
                </Link>
              </>
            ) : (
              <p className="mt-1 text-sm text-muted">You are not a class teacher this year.</p>
            )}
            <h2 className="mt-5 border-t border-line pt-4 font-semibold">Book assistant</h2>
            <p className="mt-1 text-sm text-muted">
              Ask questions about your subjects' textbooks, with page sources.
            </p>
            <Link
              to="/teacher/assistant"
              className="mt-3 inline-block text-sm font-medium text-ink underline underline-offset-4"
            >
              Ask the book
            </Link>
          </Panel>
        </div>
      )}
    </>
  )
}
