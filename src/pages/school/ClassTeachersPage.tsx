import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Save } from 'lucide-react'
import { useState } from 'react'

import { PageHeader } from '@/components/layout/PageHeader'
import { NeedsYear } from '@/components/school/NeedsYear'
import { YearSelect } from '@/components/school/YearSelect'
import { FilterSelect, TableBody, TableControls } from '@/components/table/TableKit'
import { useTable } from '@/components/table/useTable'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/field'
import { Panel, Spinner, Table, Td, Th, Toolbar } from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { STANDARDS, useSelectedYear, useTeacherOptions } from '@/hooks/school'
import { api } from '@/lib/api'
import type { Section } from '@/lib/types'

export function ClassTeachersPage() {
  const { years, year, setYear } = useSelectedYear()
  if (years.isPending) return <Spinner />
  if (!year)
    return (
      <>
        <PageHeader title="Class teachers" />
        <NeedsYear />
      </>
    )
  // Keyed by year so unsaved changes never carry over to another year.
  return (
    <ClassTeachers
      key={year.id}
      yearId={year.id}
      yearName={year.name}
      years={years.data ?? []}
      setYear={setYear}
    />
  )
}

function ClassTeachers({
  yearId,
  yearName,
  years,
  setYear,
}: {
  yearId: string
  yearName: string
  years: { id: string; name: string; is_current: boolean; start_date: string; end_date: string }[]
  setYear: (id: string) => void
}) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const teachers = useTeacherOptions()
  const table = useTable<Section>(
    ['class-teachers', yearId],
    `/school/class-teachers?academic_year_id=${yearId}`,
    {
      standard: '',
      assigned: '',
    },
  )
  // Unsaved choices, kept across pages and searches until saved.
  const [changes, setChanges] = useState<Record<string, string | null>>({})

  const save = useMutation({
    mutationFn: () =>
      api(`/school/class-teachers?academic_year_id=${yearId}`, {
        method: 'PUT',
        json: {
          items: Object.entries(changes).map(([section_id, teacher_id]) => ({
            section_id,
            teacher_id,
          })),
        },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries()
      setChanges({})
      toast('Class teachers saved.')
    },
    onError: (err) => toast(err.message, 'error'),
  })

  // Which class each teacher leads, counting unsaved changes.
  const leads = new Map<string, string>()
  teachers.data?.forEach((t) => t.class_teacher_of && leads.set(t.id, t.class_teacher_of))
  table.query.data?.items.forEach((s) => {
    if (s.id in changes) {
      for (const [tid, cls] of leads) if (cls === s.label) leads.delete(tid)
      const chosen = changes[s.id]
      if (chosen) leads.set(chosen, s.label)
    }
  })
  const pending = Object.keys(changes).length

  return (
    <>
      <PageHeader title="Class teachers">
        A class teacher adds their class's students and prints parent login slips. Each teacher can
        be class teacher of one class in {yearName}.
      </PageHeader>
      <Toolbar>
        <YearSelect years={years} value={yearId} onChange={setYear} />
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
      <Panel className="max-w-3xl">
        <TableControls
          search={table.search}
          onSearch={table.setSearch}
          placeholder="Search a class, for example 7-B"
        >
          <FilterSelect
            label="Standard"
            value={table.filters.standard}
            onChange={(v) => table.setFilter('standard', v)}
            options={[
              ['', 'All standards'],
              ...STANDARDS.map((s): [string, string] => [String(s), `Standard ${s}`]),
            ]}
          />
          <FilterSelect
            label="Class teacher"
            value={table.filters.assigned}
            onChange={(v) => table.setFilter('assigned', v)}
            options={[
              ['', 'With or without'],
              ['yes', 'Has a class teacher'],
              ['no', 'Needs a class teacher'],
            ]}
          />
        </TableControls>
        <TableBody
          query={table.query}
          onPage={table.setPage}
          isFiltered={table.isFiltered}
          emptyTitle="No classes in this year yet"
        >
          {(items) => (
            <Table>
              <thead>
                <tr>
                  <Th className="w-32">Class</Th>
                  <Th className="w-28 text-center">Students</Th>
                  <Th>Class teacher</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((s) => {
                  const value = s.id in changes ? changes[s.id] : s.class_teacher_id
                  return (
                    <tr key={s.id}>
                      <Td className="font-medium">{s.label}</Td>
                      <Td className="text-center">{s.student_count}</Td>
                      <Td>
                        <Select
                          aria-label={`Class teacher of ${s.label}`}
                          value={value ?? ''}
                          className={s.id in changes ? 'border-ink bg-ink-soft' : ''}
                          onChange={(e) => {
                            const next = e.target.value || null
                            setChanges((c) => {
                              const copy = { ...c }
                              if (s.class_teacher_id === next) delete copy[s.id]
                              else copy[s.id] = next
                              return copy
                            })
                          }}
                        >
                          <option value="">No class teacher</option>
                          {teachers.data?.map((t) => {
                            const elsewhere = leads.get(t.id)
                            const busy = !!elsewhere && elsewhere !== s.label
                            return (
                              <option key={t.id} value={t.id} disabled={busy}>
                                {t.full_name}
                                {busy ? ` (class teacher of ${elsewhere})` : ''}
                              </option>
                            )
                          })}
                        </Select>
                      </Td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
          )}
        </TableBody>
      </Panel>
    </>
  )
}
