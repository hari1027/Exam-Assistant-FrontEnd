import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { PageHeader } from '@/components/layout/PageHeader'
import { NeedsYear } from '@/components/school/NeedsYear'
import { YearSelect } from '@/components/school/YearSelect'
import { Button } from '@/components/ui/button'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { Field, FormError, Input, Select } from '@/components/ui/field'
import { EmptyState, ErrorNote, Panel, Spinner, Toolbar } from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { STANDARDS, useSections, useSelectedYear } from '@/hooks/school'
import { api } from '@/lib/api'
import type { Section } from '@/lib/types'

export function ClassesPage() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const { years, year, setYear } = useSelectedYear()
  const sections = useSections(year?.id)

  const [adding, setAdding] = useState(false)
  const [standard, setStandard] = useState(6)
  const [names, setNames] = useState('A, B')
  const [error, setError] = useState<string | null>(null)
  const [renaming, setRenaming] = useState<Section | null>(null)
  const [newName, setNewName] = useState('')
  const [deleting, setDeleting] = useState<Section | null>(null)

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['sections'] })

  const add = useMutation({
    mutationFn: () =>
      api<Section[]>('/school/sections', {
        method: 'POST',
        json: {
          academic_year_id: year!.id,
          standard,
          names: names.split(/[,\s]+/).filter(Boolean),
        },
      }),
    onSuccess: async (created) => {
      await refresh()
      toast(
        created.length
          ? `Added ${created.map((s) => s.label).join(', ')}.`
          : 'Those classes already exist.',
      )
      setAdding(false)
    },
    onError: (err) => setError(err.message),
  })
  const rename = useMutation({
    mutationFn: () =>
      api(`/school/sections/${renaming!.id}`, { method: 'PATCH', json: { name: newName } }),
    onSuccess: async () => {
      await refresh()
      setRenaming(null)
    },
    onError: (err) => toast(err.message, 'error'),
  })
  const remove = useMutation({
    mutationFn: (s: Section) => api(`/school/sections/${s.id}`, { method: 'DELETE' }),
    onSuccess: async (_, s) => {
      await refresh()
      toast(`${s.label} removed.`)
      setDeleting(null)
    },
    onError: (err) => {
      toast(err.message, 'error')
      setDeleting(null)
    },
  })

  if (years.isPending) return <Spinner />
  if (!year)
    return (
      <>
        <PageHeader title="Classes" />
        <NeedsYear />
      </>
    )

  const byStandard = STANDARDS.map((std) => ({
    std,
    list: (sections.data ?? []).filter((s) => s.standard === std),
  })).filter((g) => g.list.length)

  return (
    <>
      <PageHeader title="Classes">
        Each class is a standard and a section, for example 7-B, in {year.name}.
      </PageHeader>
      <Toolbar>
        <YearSelect years={years.data ?? []} value={year.id} onChange={setYear} />
        <Button
          onClick={() => {
            setError(null)
            setAdding(true)
          }}
        >
          <Plus size={16} aria-hidden /> Add classes
        </Button>
      </Toolbar>

      {sections.isPending ? (
        <Spinner />
      ) : sections.isError ? (
        <ErrorNote error={sections.error} />
      ) : byStandard.length === 0 ? (
        <Panel>
          <EmptyState title="No classes in this year yet">
            Add them standard by standard, for example Standard 6 with sections A, B, C.
          </EmptyState>
        </Panel>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {byStandard.map(({ std, list }) => (
            <Panel key={std} className="p-4">
              <h2 className="mb-3 font-semibold">Standard {std}</h2>
              <ul className="space-y-1">
                {list.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between rounded px-2 py-1.5 hover:bg-ink-soft"
                  >
                    <span>
                      <span className="font-medium">{s.label}</span>
                      <span className="ml-2 text-sm text-muted">
                        {s.student_count} students
                        {s.class_teacher_name ? `, ${s.class_teacher_name}` : ''}
                      </span>
                    </span>
                    <span>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Rename ${s.label}`}
                        onClick={() => {
                          setNewName(s.name)
                          setRenaming(s)
                        }}
                      >
                        <Pencil size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${s.label}`}
                        onClick={() => setDeleting(s)}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>
      )}

      <Dialog
        open={adding}
        onClose={() => setAdding(false)}
        title="Add classes"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button onClick={() => add.mutate()} disabled={add.isPending}>
              Add
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormError message={error} />
          <Field label="Standard" htmlFor="std">
            <Select id="std" value={standard} onChange={(e) => setStandard(Number(e.target.value))}>
              {STANDARDS.map((s) => (
                <option key={s} value={s}>
                  Standard {s}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Sections"
            htmlFor="names"
            hint="Separate with commas, for example A, B, C. Existing ones are skipped."
          >
            <Input id="names" value={names} onChange={(e) => setNames(e.target.value)} />
          </Field>
        </div>
      </Dialog>

      <Dialog
        open={renaming !== null}
        onClose={() => setRenaming(null)}
        title={`Rename ${renaming?.label ?? ''}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRenaming(null)}>
              Cancel
            </Button>
            <Button onClick={() => rename.mutate()} disabled={!newName.trim() || rename.isPending}>
              Save
            </Button>
          </>
        }
      >
        <Field label="Section name" htmlFor="rename">
          <Input id="rename" value={newName} onChange={(e) => setNewName(e.target.value)} />
        </Field>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={`Remove ${deleting?.label}?`}
        message="Only a class with no students can be removed. Its subject teachers and class teacher are cleared."
        confirmLabel="Remove class"
        danger
        busy={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </>
  )
}
