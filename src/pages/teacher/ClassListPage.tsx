import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { StudentList } from '@/components/school/StudentList'
import { Spinner } from '@/components/ui/misc'
import { api } from '@/lib/api'
import type { MyWork } from '@/lib/types'

/** A class a teacher teaches: the student list, read-only. */
export function ClassListPage() {
  const { sectionId = '' } = useParams()
  const work = useQuery({ queryKey: ['my-work'], queryFn: () => api<MyWork>('/school/my-work') })
  if (work.isPending) return <Spinner />
  const subjects = work.data?.teaching.filter((t) => t.section_id === sectionId) ?? []
  const label = subjects[0]?.section_label ?? work.data?.class_teacher_of?.label ?? 'Class'
  const isMine = work.data?.class_teacher_of?.section_id === sectionId
  return (
    <>
      <PageHeader title={`Class ${label}`}>
        {subjects.length
          ? `You teach ${subjects.map((s) => s.subject_name).join(', ')} here.`
          : null}
      </PageHeader>
      <StudentList sectionId={sectionId} label={label} canManage={isMine} />
    </>
  )
}
