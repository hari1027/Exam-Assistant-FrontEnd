import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus } from 'lucide-react'
import { useState } from 'react'

import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field, Input, Select } from '@/components/ui/field'
import { Badge, EmptyState, ErrorNote, Panel, Spinner, Toolbar } from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { STANDARDS, useSubjects } from '@/hooks/school'
import { api } from '@/lib/api'
import type { Subject } from '@/lib/types'

export function SubjectsPage() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const subjects = useSubjects()
  const [editing, setEditing] = useState<Subject | 'new' | null>(null)
  const [name, setName] = useState('')
  const [standard, setStandard] = useState(6)

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['subjects'] })
  const onError = (err: Error) => toast(err.message, 'error')

  const defaults = useMutation({
    mutationFn: () => api<Subject[]>('/school/subjects/defaults', { method: 'POST' }),
    onSuccess: async (added) => {
      await refresh()
      toast(
        added.length
          ? `Added ${added.length} subjects.`
          : 'All the default subjects are already there.',
      )
    },
    onError,
  })
  const save = useMutation({
    mutationFn: () =>
      editing === 'new'
        ? api('/school/subjects', { method: 'POST', json: { standard, name } })
        : api(`/school/subjects/${(editing as Subject).id}`, { method: 'PATCH', json: { name } }),
    onSuccess: async () => {
      await refresh()
      setEditing(null)
    },
    onError,
  })
  const toggle = useMutation({
    mutationFn: (s: Subject) =>
      api(`/school/subjects/${s.id}`, { method: 'PATCH', json: { is_active: !s.is_active } }),
    onSuccess: async (_, s) => {
      await queryClient.invalidateQueries()
      toast(
        s.is_active
          ? `${s.name} retired. Its subject teachers were cleared.`
          : `${s.name} is back in use.`,
      )
    },
    onError,
  })

  return (
    <>
      <PageHeader title="Subjects">
        The subjects taught in each standard. Retire a subject instead of deleting it, so past marks
        stay intact.
      </PageHeader>
      <Toolbar>
        <Button onClick={() => defaults.mutate()} disabled={defaults.isPending}>
          Add Tamil Nadu subjects
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            setName('')
            setEditing('new')
          }}
        >
          <Plus size={16} aria-hidden /> Add subject
        </Button>
      </Toolbar>
      {subjects.isPending ? (
        <Spinner />
      ) : subjects.isError ? (
        <ErrorNote error={subjects.error} />
      ) : subjects.data.length === 0 ? (
        <Panel>
          <EmptyState title="No subjects yet">
            "Add Tamil Nadu subjects" adds Tamil, English, Mathematics, Science and Social Science
            for Standards 6 to 10, and the Higher Secondary subjects (Physics, Chemistry, Biology,
            Computer Science, Accountancy, Commerce, Economics and others) for Standards 11 and 12.
            Remove any your school doesn't teach.
          </EmptyState>
        </Panel>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {STANDARDS.map((std) => {
            const list = subjects.data.filter((s) => s.standard === std)
            if (!list.length) return null
            return (
              <Panel key={std} className="p-4">
                <h2 className="mb-3 font-semibold">Standard {std}</h2>
                <ul className="space-y-1">
                  {list.map((s) => (
                    <li
                      key={s.id}
                      className="flex items-center justify-between rounded px-2 py-1 hover:bg-ink-soft"
                    >
                      <span className={s.is_active ? '' : 'text-muted line-through'}>
                        {s.name} {!s.is_active && <Badge>Retired</Badge>}
                      </span>
                      <span className="flex">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Rename ${s.name}`}
                          onClick={() => {
                            setName(s.name)
                            setEditing(s)
                          }}
                        >
                          <Pencil size={14} />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => toggle.mutate(s)}>
                          {s.is_active ? 'Retire' : 'Restore'}
                        </Button>
                      </span>
                    </li>
                  ))}
                </ul>
              </Panel>
            )
          })}
        </div>
      )}

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add subject' : 'Rename subject'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => save.mutate()}
              disabled={name.trim().length < 2 || save.isPending}
            >
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {editing === 'new' && (
            <Field label="Standard" htmlFor="std">
              <Select
                id="std"
                value={standard}
                onChange={(e) => setStandard(Number(e.target.value))}
              >
                {STANDARDS.map((s) => (
                  <option key={s} value={s}>
                    Standard {s}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Subject name" htmlFor="subject">
            <Input id="subject" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
        </div>
      </Dialog>
    </>
  )
}
