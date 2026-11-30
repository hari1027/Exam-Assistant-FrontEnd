import { useSearchParams } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { NeedsYear } from '@/components/school/NeedsYear'
import { StudentList } from '@/components/school/StudentList'
import { YearSelect } from '@/components/school/YearSelect'
import { Field, Select } from '@/components/ui/field'
import { EmptyState, Panel, Spinner, Toolbar } from '@/components/ui/misc'
import { useSections, useSelectedYear } from '@/hooks/school'

export function StudentsPage() {
  const { years, year, setYear } = useSelectedYear()
  const sections = useSections(year?.id)
  const [params, setParams] = useSearchParams()

  if (years.isPending) return <Spinner />
  if (!year)
    return (
      <>
        <PageHeader title="Students" />
        <NeedsYear />
      </>
    )

  const section = sections.data?.find((s) => s.id === params.get('class')) ?? sections.data?.[0]

  return (
    <>
      <PageHeader title="Students">
        Add students and print parent login slips. Class teachers can do this for their own class
        too.
      </PageHeader>
      <Toolbar>
        <YearSelect years={years.data ?? []} value={year.id} onChange={setYear} />
        {!!sections.data?.length && (
          <Field label="Class" htmlFor="class" className="w-44">
            <Select
              id="class"
              value={section?.id}
              onChange={(e) =>
                setParams((p) => {
                  p.set('class', e.target.value)
                  return p
                })
              }
            >
              {sections.data.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} ({s.student_count})
                </option>
              ))}
            </Select>
          </Field>
        )}
      </Toolbar>
      {sections.isPending ? (
        <Spinner />
      ) : !section ? (
        <Panel>
          <EmptyState title="No classes in this year yet">Add classes first.</EmptyState>
        </Panel>
      ) : (
        <StudentList key={section.id} sectionId={section.id} label={section.label} canManage />
      )}
    </>
  )
}
