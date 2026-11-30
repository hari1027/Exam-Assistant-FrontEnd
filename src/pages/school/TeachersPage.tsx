import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { Field, FormError, Input } from '@/components/ui/field'
import { Actions, FilterSelect, TableBody, TableControls } from '@/components/table/TableKit'
import { useTable } from '@/components/table/useTable'
import {
  Badge,
  OneTimePassword,
  Panel,
  Table,
  Td,
  Th,
  Toolbar,
  Truncate,
  formatDate,
} from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import type { Teacher, TemporaryPassword } from '@/lib/types'

const schema = z.object({
  full_name: z.string().trim().min(2, 'Enter the full name.'),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9][a-z0-9._-]{2,39}$/,
      '3 to 40 characters: lowercase letters, numbers, . _ or -',
    ),
})
type Values = z.infer<typeof schema>

export function TeachersPage() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const table = useTable<Teacher>(['teachers', 'page'], '/school/teachers', {
    status: '',
    class_teacher: '',
  })
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [issued, setIssued] = useState<TemporaryPassword | null>(null)
  const [renaming, setRenaming] = useState<Teacher | null>(null)
  const [newName, setNewName] = useState('')
  const [resetting, setResetting] = useState<Teacher | null>(null)
  const [disabling, setDisabling] = useState<Teacher | null>(null)
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { full_name: '', username: '' },
  })

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['teachers'] })
  const onError = (err: Error) => toast(err.message, 'error')

  const create = async (v: Values) => {
    setError(null)
    try {
      setIssued(await api<TemporaryPassword>('/school/teachers', { method: 'POST', json: v }))
      await refresh()
      setCreating(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the account.')
    }
  }
  const rename = useMutation({
    mutationFn: () =>
      api(`/school/teachers/${renaming!.id}`, { method: 'PATCH', json: { full_name: newName } }),
    onSuccess: async () => {
      await refresh()
      setRenaming(null)
    },
    onError,
  })
  const reset = useMutation({
    mutationFn: (t: Teacher) =>
      api<TemporaryPassword>(`/school/teachers/${t.id}/reset-password`, { method: 'POST' }),
    onSuccess: async (result) => {
      await refresh()
      setResetting(null)
      setIssued(result)
    },
    onError,
  })
  const setActive = useMutation({
    mutationFn: (t: Teacher) =>
      api(`/school/teachers/${t.id}`, { method: 'PATCH', json: { is_active: !t.is_active } }),
    onSuccess: async (_, t) => {
      await refresh()
      setDisabling(null)
      toast(
        t.is_active
          ? `${t.full_name} can no longer log in to this school.`
          : `${t.full_name} can log in again.`,
      )
    },
    onError,
  })

  return (
    <>
      <PageHeader title="Teachers">
        Each teacher gets their own login. Disable a teacher who leaves; their past work is kept.
      </PageHeader>
      <Toolbar>
        <Button
          onClick={() => {
            form.reset({ full_name: '', username: '' })
            setError(null)
            setCreating(true)
          }}
        >
          <Plus size={16} aria-hidden /> Add teacher
        </Button>
      </Toolbar>
      <Panel>
        <TableControls
          search={table.search}
          onSearch={table.setSearch}
          placeholder="Search by name or username"
        >
          <FilterSelect
            label="Status"
            value={table.filters.status}
            onChange={(v) => table.setFilter('status', v)}
            options={[
              ['', 'All teachers'],
              ['active', 'Active'],
              ['disabled', 'Disabled'],
            ]}
          />
          <FilterSelect
            label="Class teacher"
            value={table.filters.class_teacher}
            onChange={(v) => table.setFilter('class_teacher', v)}
            options={[
              ['', 'Class teacher or not'],
              ['yes', 'Class teachers'],
              ['no', 'Not class teachers'],
            ]}
          />
        </TableControls>
        <TableBody
          query={table.query}
          onPage={table.setPage}
          isFiltered={table.isFiltered}
          emptyTitle="No teachers yet"
          emptyText="Add each teacher, then choose their subjects under Subject teachers."
        >
          {(items) => (
            <Table>
              <thead>
                <tr>
                  <Th>Name</Th>
                  <Th className="w-44">Username</Th>
                  <Th className="w-24 text-center">Subjects</Th>
                  <Th className="w-36">Class teacher of</Th>
                  <Th className="w-44">Last login</Th>
                  <Th className="w-64 text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((t) => (
                  <tr key={t.id} className={t.is_active ? '' : 'opacity-60'}>
                    <Td className="max-w-64">
                      <div className="flex items-center gap-2">
                        <Truncate text={t.full_name} className="font-medium" />
                        {!t.is_active && <Badge tone="mark">Disabled</Badge>}
                        {t.is_active && t.must_change_password && <Badge>Not logged in yet</Badge>}
                      </div>
                    </Td>
                    <Td className="max-w-44 font-mono">
                      <Truncate text={t.username} />
                    </Td>
                    <Td className="text-center">{t.subjects_taught}</Td>
                    <Td>{t.class_teacher_of ?? '-'}</Td>
                    <Td className="text-muted">{formatDate(t.last_login_at)}</Td>
                    <Td>
                      <Actions>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setNewName(t.full_name)
                            setRenaming(t)
                          }}
                        >
                          <Pencil size={14} aria-hidden /> Rename
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setResetting(t)}>
                          Reset password
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => (t.is_active ? setDisabling(t) : setActive.mutate(t))}
                        >
                          {t.is_active ? 'Disable' : 'Enable'}
                        </Button>
                      </Actions>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </TableBody>
      </Panel>

      <Dialog
        open={creating}
        onClose={() => setCreating(false)}
        title="Add teacher"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>
              Cancel
            </Button>
            <Button type="submit" form="teacher-form" disabled={form.formState.isSubmitting}>
              Create login
            </Button>
          </>
        }
      >
        <form
          id="teacher-form"
          onSubmit={form.handleSubmit(create)}
          className="space-y-4"
          noValidate
        >
          <FormError message={error} />
          <Field
            label="Full name"
            htmlFor="full_name"
            error={form.formState.errors.full_name?.message}
          >
            <Input id="full_name" {...form.register('full_name')} />
          </Field>
          <Field
            label="Username"
            htmlFor="username"
            hint="For example kavitha.svm01. Usernames are unique across all schools, so adding your school code helps."
            error={form.formState.errors.username?.message}
          >
            <Input id="username" autoCapitalize="none" {...form.register('username')} />
          </Field>
        </form>
      </Dialog>

      <Dialog
        open={renaming !== null}
        onClose={() => setRenaming(null)}
        title="Rename teacher"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRenaming(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => rename.mutate()}
              disabled={newName.trim().length < 2 || rename.isPending}
            >
              Save
            </Button>
          </>
        }
      >
        <Field label="Full name" htmlFor="rename">
          <Input id="rename" value={newName} onChange={(e) => setNewName(e.target.value)} />
        </Field>
      </Dialog>

      <ConfirmDialog
        open={resetting !== null}
        onClose={() => setResetting(null)}
        title="Reset password?"
        message={`${resetting?.full_name} will be signed out and must log in with a new temporary password.`}
        confirmLabel="Reset password"
        busy={reset.isPending}
        onConfirm={() => resetting && reset.mutate(resetting)}
      />
      <ConfirmDialog
        open={disabling !== null}
        onClose={() => setDisabling(null)}
        title={`Disable ${disabling?.full_name}?`}
        message="They lose access immediately. Their subjects stay assigned until you change them."
        confirmLabel="Disable teacher"
        danger
        busy={setActive.isPending}
        onConfirm={() => disabling && setActive.mutate(disabling)}
      />
      <Dialog
        open={issued !== null}
        onClose={() => setIssued(null)}
        title="Login details"
        footer={<Button onClick={() => setIssued(null)}>Done</Button>}
      >
        {issued && (
          <OneTimePassword username={issued.username} password={issued.temporary_password} />
        )}
      </Dialog>
    </>
  )
}
