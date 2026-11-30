import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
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
import type { Option, SchoolAdmin, TemporaryPassword } from '@/lib/types'

const USERNAME = /^[a-z0-9][a-z0-9._-]{2,39}$/

const schema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(USERNAME, '3 to 40 characters: lowercase letters, numbers, . _ or -'),
  full_name: z.string().trim().min(2, 'Enter the full name.'),
})
type Values = z.infer<typeof schema>

function SchoolPicker({
  schools,
  selected,
  onChange,
}: {
  schools: Option[]
  selected: string[]
  onChange: (ids: string[]) => void
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-medium">Schools they manage</legend>
      <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border border-line p-2">
        {schools.map((s) => (
          <label
            key={s.id}
            className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-ink-soft"
          >
            <input
              type="checkbox"
              checked={selected.includes(s.id)}
              onChange={(e) =>
                onChange(
                  e.target.checked ? [...selected, s.id] : selected.filter((x) => x !== s.id),
                )
              }
            />
            {s.name} <span className="font-mono text-xs text-muted">{s.code}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function SchoolAdminsPage() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const table = useTable<SchoolAdmin>(['school-admins'], '/admin/school-admins', {
    status: '',
    school_id: '',
  })
  const schools = useQuery({
    queryKey: ['schools', 'options'],
    queryFn: () => api<Option[]>('/admin/schools/options'),
  })

  const [creating, setCreating] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [formError, setFormError] = useState<string | null>(null)
  const [issued, setIssued] = useState<TemporaryPassword | null>(null)
  const [linking, setLinking] = useState<SchoolAdmin | null>(null)
  const [resetting, setResetting] = useState<SchoolAdmin | null>(null)
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { username: '', full_name: '' },
  })

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['school-admins'] })

  const create = async (v: Values) => {
    setFormError(null)
    if (selected.length === 0) return setFormError('Choose at least one school.')
    try {
      const result = await api<TemporaryPassword>('/admin/school-admins', {
        method: 'POST',
        json: { ...v, school_ids: selected },
      })
      await refresh()
      setCreating(false)
      setIssued(result)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not create the account.')
    }
  }

  const saveLinks = useMutation({
    mutationFn: () =>
      api(`/admin/school-admins/${linking!.id}/schools`, {
        method: 'PUT',
        json: { school_ids: selected },
      }),
    onSuccess: async () => {
      await refresh()
      toast('Schools updated.')
      setLinking(null)
    },
    onError: (err) => toast(err.message, 'error'),
  })

  const reset = useMutation({
    mutationFn: (a: SchoolAdmin) =>
      api<TemporaryPassword>(`/admin/school-admins/${a.id}/reset-password`, { method: 'POST' }),
    onSuccess: async (result) => {
      await refresh()
      setResetting(null)
      setIssued(result)
    },
    onError: (err) => toast(err.message, 'error'),
  })

  const setActive = useMutation({
    mutationFn: (a: SchoolAdmin) =>
      api(`/admin/school-admins/${a.id}`, { method: 'PATCH', json: { is_active: !a.is_active } }),
    onSuccess: async (_, a) => {
      await refresh()
      toast(
        a.is_active ? `${a.full_name} can no longer log in.` : `${a.full_name} can log in again.`,
      )
    },
    onError: (err) => toast(err.message, 'error'),
  })

  return (
    <>
      <PageHeader title="School admins">
        Principals and office staff who run a school. One person can manage several schools.
      </PageHeader>
      <Toolbar>
        <Button
          onClick={() => {
            form.reset({ username: '', full_name: '' })
            setSelected([])
            setFormError(null)
            setCreating(true)
          }}
          disabled={!schools.data?.length}
        >
          <Plus size={16} aria-hidden /> Add school admin
        </Button>
        {schools.data?.length === 0 && (
          <span className="self-center text-sm text-muted">Add a school first.</span>
        )}
      </Toolbar>

      <Panel>
        <TableControls
          search={table.search}
          onSearch={table.setSearch}
          placeholder="Search by name or username"
        >
          <FilterSelect
            label="School"
            value={table.filters.school_id}
            onChange={(v) => table.setFilter('school_id', v)}
            options={[
              ['', 'All schools'],
              ...(schools.data ?? []).map((s): [string, string] => [s.id, s.name]),
            ]}
          />
          <FilterSelect
            label="Status"
            value={table.filters.status}
            onChange={(v) => table.setFilter('status', v)}
            options={[
              ['', 'All statuses'],
              ['active', 'Active'],
              ['disabled', 'Disabled'],
            ]}
          />
        </TableControls>
        <TableBody
          query={table.query}
          onPage={table.setPage}
          isFiltered={table.isFiltered}
          emptyTitle="No school admins yet"
        >
          {(items) => (
            <Table>
              <thead>
                <tr>
                  <Th>Name</Th>
                  <Th className="w-44">Username</Th>
                  <Th className="w-40">Schools</Th>
                  <Th className="w-44">Last login</Th>
                  <Th className="w-72 text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id} className={a.is_active ? '' : 'opacity-60'}>
                    <Td className="max-w-64">
                      <div className="flex items-center gap-2">
                        <Truncate text={a.full_name} className="font-medium" />
                        {!a.is_active && <Badge tone="mark">Disabled</Badge>}
                        {a.is_active && a.must_change_password && <Badge>Not logged in yet</Badge>}
                      </div>
                    </Td>
                    <Td className="max-w-44 font-mono">
                      <Truncate text={a.username} />
                    </Td>
                    <Td className="max-w-40">
                      <Truncate text={a.schools.map((s) => s.code).join(', ') || '-'} />
                    </Td>
                    <Td className="text-muted">{formatDate(a.last_login_at)}</Td>
                    <Td>
                      <Actions>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelected(a.schools.map((s) => s.id))
                            setLinking(a)
                          }}
                        >
                          Schools
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setResetting(a)}>
                          Reset password
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setActive.mutate(a)}>
                          {a.is_active ? 'Disable' : 'Enable'}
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
        title="Add school admin"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>
              Cancel
            </Button>
            <Button type="submit" form="admin-form" disabled={form.formState.isSubmitting}>
              Create account
            </Button>
          </>
        }
      >
        <form id="admin-form" onSubmit={form.handleSubmit(create)} className="space-y-4" noValidate>
          <FormError message={formError} />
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
            hint="For example rani.svm01. Usernames are unique across all schools."
            error={form.formState.errors.username?.message}
          >
            <Input id="username" autoCapitalize="none" {...form.register('username')} />
          </Field>
          <SchoolPicker schools={schools.data ?? []} selected={selected} onChange={setSelected} />
        </form>
      </Dialog>

      <Dialog
        open={linking !== null}
        onClose={() => setLinking(null)}
        title={`Schools for ${linking?.full_name ?? ''}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setLinking(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => saveLinks.mutate()}
              disabled={selected.length === 0 || saveLinks.isPending}
            >
              Save
            </Button>
          </>
        }
      >
        <SchoolPicker schools={schools.data ?? []} selected={selected} onChange={setSelected} />
      </Dialog>

      <ConfirmDialog
        open={resetting !== null}
        onClose={() => setResetting(null)}
        title="Reset password?"
        message={`${resetting?.full_name} will be signed out everywhere and must log in with a new temporary password.`}
        confirmLabel="Reset password"
        busy={reset.isPending}
        onConfirm={() => resetting && reset.mutate(resetting)}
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
