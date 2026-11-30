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
import { Badge, Panel, Table, Td, Th, Toolbar, Truncate } from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import type { School } from '@/lib/types'

const schema = z.object({
  name: z.string().trim().min(2, 'Enter the school name.'),
  code: z
    .string()
    .trim()
    .min(2, 'Use 2 to 20 letters or numbers.')
    .max(20, 'Use 2 to 20 letters or numbers.')
    .regex(/^[A-Za-z0-9-]+$/, 'Letters, numbers and - only.'),
  city: z.string().trim(),
  address: z.string().trim(),
})
type Values = z.infer<typeof schema>

function SchoolForm({ school, onDone }: { school: School | null; onDone: () => void }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: school
      ? { name: school.name, code: school.code, city: school.city, address: school.address }
      : { name: '', code: '', city: '', address: '' },
  })
  const save = async (v: Values) => {
    setError(null)
    try {
      if (school) {
        await api(`/admin/schools/${school.id}`, {
          method: 'PATCH',
          json: { name: v.name, city: v.city, address: v.address },
        })
      } else {
        await api('/admin/schools', { method: 'POST', json: v })
      }
      await queryClient.invalidateQueries({ queryKey: ['schools'] })
      toast(school ? 'School updated.' : 'School added.')
      onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.')
    }
  }
  return (
    <form id="school-form" onSubmit={handleSubmit(save)} className="space-y-4" noValidate>
      <FormError message={error} />
      <Field label="School name" htmlFor="name" error={formState.errors.name?.message}>
        <Input id="name" {...register('name')} />
      </Field>
      <Field
        label="School code"
        htmlFor="code"
        hint="Short and unique, for example SVM01. It starts every parent username."
        error={formState.errors.code?.message}
      >
        <Input id="code" disabled={!!school} className="uppercase" {...register('code')} />
      </Field>
      <Field label="City" htmlFor="city">
        <Input id="city" {...register('city')} />
      </Field>
      <Field label="Address" htmlFor="address">
        <Input id="address" {...register('address')} />
      </Field>
    </form>
  )
}

export function SchoolsPage() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const table = useTable<School>(['schools'], '/admin/schools', { status: '' })
  const [editing, setEditing] = useState<School | 'new' | null>(null)
  const [toggling, setToggling] = useState<School | null>(null)

  const toggle = useMutation({
    mutationFn: (s: School) =>
      api(`/admin/schools/${s.id}/${s.status === 'active' ? 'suspend' : 'reactivate'}`, {
        method: 'POST',
      }),
    onSuccess: async (_, s) => {
      await queryClient.invalidateQueries({ queryKey: ['schools'] })
      toast(s.status === 'active' ? `${s.name} suspended.` : `${s.name} reactivated.`)
      setToggling(null)
    },
    onError: (err) => toast(err.message, 'error'),
  })

  return (
    <>
      <PageHeader title="Schools">
        Schools using Exam Assistant. Suspending a school signs out all its users at once.
      </PageHeader>
      <Toolbar>
        <Button onClick={() => setEditing('new')}>
          <Plus size={16} aria-hidden /> Add school
        </Button>
      </Toolbar>
      <Panel>
        <TableControls
          search={table.search}
          onSearch={table.setSearch}
          placeholder="Search by name, code or city"
        >
          <FilterSelect
            label="Status"
            value={table.filters.status}
            onChange={(v) => table.setFilter('status', v)}
            options={[
              ['', 'All statuses'],
              ['active', 'Active'],
              ['suspended', 'Suspended'],
            ]}
          />
        </TableControls>
        <TableBody
          query={table.query}
          onPage={table.setPage}
          isFiltered={table.isFiltered}
          emptyTitle="No schools yet"
          emptyText="Add the first school, then create its school admin."
        >
          {(items) => (
            <Table>
              <thead>
                <tr>
                  <Th>School</Th>
                  <Th className="w-28">Code</Th>
                  <Th className="w-36">City</Th>
                  <Th className="w-24 text-center">Admins</Th>
                  <Th className="w-28">Status</Th>
                  <Th className="w-48 text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((s) => (
                  <tr key={s.id}>
                    <Td className="max-w-72 font-medium">
                      <Truncate text={s.name} />
                    </Td>
                    <Td className="font-mono">{s.code}</Td>
                    <Td className="max-w-36">
                      <Truncate text={s.city || '-'} />
                    </Td>
                    <Td className="text-center">{s.admin_count}</Td>
                    <Td>
                      <Badge tone={s.status === 'active' ? 'ok' : 'mark'}>
                        {s.status === 'active' ? 'Active' : 'Suspended'}
                      </Badge>
                    </Td>
                    <Td>
                      <Actions>
                        <Button variant="ghost" size="sm" onClick={() => setEditing(s)}>
                          <Pencil size={14} aria-hidden /> Edit
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setToggling(s)}>
                          {s.status === 'active' ? 'Suspend' : 'Reactivate'}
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
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add school' : 'Edit school'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" form="school-form">
              Save
            </Button>
          </>
        }
      >
        {editing !== null && (
          <SchoolForm school={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />
        )}
      </Dialog>

      <ConfirmDialog
        open={toggling !== null}
        onClose={() => setToggling(null)}
        title={toggling?.status === 'active' ? 'Suspend this school?' : 'Reactivate this school?'}
        message={
          toggling?.status === 'active'
            ? `Everyone at ${toggling?.name} will be signed out and unable to log in until you reactivate it. Their data is kept.`
            : `Everyone at ${toggling?.name} will be able to log in again.`
        }
        confirmLabel={toggling?.status === 'active' ? 'Suspend school' : 'Reactivate school'}
        danger={toggling?.status === 'active'}
        busy={toggle.isPending}
        onConfirm={() => toggling && toggle.mutate(toggling)}
      />
    </>
  )
}
