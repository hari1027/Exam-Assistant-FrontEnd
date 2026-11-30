import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { PageHeader } from '@/components/layout/PageHeader'
import { Actions, TableBody, TableControls } from '@/components/table/TableKit'
import { useTable } from '@/components/table/useTable'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field, FormError, Input } from '@/components/ui/field'
import { Badge, Panel, Table, Td, Th, Toolbar } from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import type { Year } from '@/lib/types'

function suggestion() {
  const now = new Date()
  const start = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1 // years start in June
  return {
    name: `${start}-${String(start + 1).slice(2)}`,
    start_date: `${start}-06-01`,
    end_date: `${start + 1}-04-30`,
  }
}

const schema = z
  .object({
    name: z.string().regex(/^\d{4}-\d{2}$/, 'Write it like 2026-27.'),
    start_date: z.string().min(1, 'Choose the first day.'),
    end_date: z.string().min(1, 'Choose the last day.'),
  })
  .refine((v) => v.end_date > v.start_date, {
    message: 'The end must be after the start.',
    path: ['end_date'],
  })
type Values = z.infer<typeof schema>

const fmt = (d: string) => new Date(d).toLocaleDateString('en-IN', { dateStyle: 'medium' })

export function YearsPage() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const table = useTable<Year>(['years', 'page'], '/school/years')
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: suggestion() })

  const refresh = () => queryClient.invalidateQueries()
  const create = async (v: Values) => {
    setError(null)
    try {
      await api<Year>('/school/years', { method: 'POST', json: v })
      await refresh()
      toast(`${v.name} added.`)
      setOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.')
    }
  }
  const makeCurrent = useMutation({
    mutationFn: (y: Year) => api(`/school/years/${y.id}/make-current`, { method: 'POST' }),
    onSuccess: async (_, y) => {
      await refresh()
      toast(`${y.name} is now the current year.`)
    },
    onError: (err) => toast(err.message, 'error'),
  })

  return (
    <>
      <PageHeader title="Academic years">
        Classes, subject teachers and students belong to a year. The current year is used everywhere
        by default.
      </PageHeader>
      <Toolbar>
        <Button
          onClick={() => {
            form.reset(suggestion())
            setError(null)
            setOpen(true)
          }}
        >
          <Plus size={16} aria-hidden /> Add year
        </Button>
      </Toolbar>
      <Panel className="max-w-3xl">
        <TableControls
          search={table.search}
          onSearch={table.setSearch}
          placeholder="Search by year, for example 2026"
        />
        <TableBody
          query={table.query}
          onPage={table.setPage}
          isFiltered={table.isFiltered}
          emptyTitle="No academic year yet"
          emptyText="Add the current year to start setting up classes."
        >
          {(items) => (
            <Table>
              <thead>
                <tr>
                  <Th>Year</Th>
                  <Th>Starts</Th>
                  <Th>Ends</Th>
                  <Th className="w-40 text-right">Status</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((y) => (
                  <tr key={y.id}>
                    <Td className="font-medium">{y.name}</Td>
                    <Td>{fmt(y.start_date)}</Td>
                    <Td>{fmt(y.end_date)}</Td>
                    <Td>
                      <Actions>
                        {y.is_current ? (
                          <span className="pr-2">
                            <Badge tone="ink">Current year</Badge>
                          </span>
                        ) : (
                          <Button variant="ghost" size="sm" onClick={() => makeCurrent.mutate(y)}>
                            Make current
                          </Button>
                        )}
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
        open={open}
        onClose={() => setOpen(false)}
        title="Add academic year"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="year-form">
              Save
            </Button>
          </>
        }
      >
        <form id="year-form" onSubmit={form.handleSubmit(create)} className="space-y-4" noValidate>
          <FormError message={error} />
          <Field label="Name" htmlFor="name" error={form.formState.errors.name?.message}>
            <Input id="name" {...form.register('name')} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field
              label="First day"
              htmlFor="start"
              error={form.formState.errors.start_date?.message}
            >
              <Input id="start" type="date" {...form.register('start_date')} />
            </Field>
            <Field label="Last day" htmlFor="end" error={form.formState.errors.end_date?.message}>
              <Input id="end" type="date" {...form.register('end_date')} />
            </Field>
          </div>
        </form>
      </Dialog>
    </>
  )
}
