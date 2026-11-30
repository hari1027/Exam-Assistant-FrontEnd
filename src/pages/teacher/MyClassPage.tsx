import { useQuery } from '@tanstack/react-query'

import { PageHeader } from '@/components/layout/PageHeader'
import { StudentList } from '@/components/school/StudentList'
import { EmptyState, Panel, Spinner } from '@/components/ui/misc'
import { api } from '@/lib/api'
import type { MyWork } from '@/lib/types'

export function MyClassPage() {
  const work = useQuery({ queryKey: ['my-work'], queryFn: () => api<MyWork>('/school/my-work') })
  if (work.isPending) return <Spinner />
  const mine = work.data?.class_teacher_of
  return (
    <>
      <PageHeader title={mine ? `My class: ${mine.label}` : 'My class'}>
        Add your students and print login slips for their parents.
      </PageHeader>
      {mine ? (
        <StudentList sectionId={mine.section_id} label={mine.label} canManage />
      ) : (
        <Panel>
          <EmptyState title="You are not a class teacher this year" />
        </Panel>
      )}
    </>
  )
}
