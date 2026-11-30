import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Printer, Upload } from 'lucide-react'
import { useState } from 'react'

import { Actions, FilterSelect, TableBody, TableControls } from '@/components/table/TableKit'
import { useTable } from '@/components/table/useTable'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field, FormError, Input } from '@/components/ui/field'
import { FilePicker } from '@/components/ui/file-picker'
import { Badge, Panel, Table, Td, Th, Toolbar, Truncate } from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { api, downloadFile } from '@/lib/api'
import type { ImportResult, Student } from '@/lib/types'

/**
 * A class's students (searched, filtered and paged on the server). With
 * canManage (school admin or the class teacher): add, import, edit, mark as
 * left, and print parent login slips.
 */
export function StudentList({
  sectionId,
  label,
  canManage,
}: {
  sectionId: string
  label: string
  canManage: boolean
}) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const table = useTable<Student>(
    ['students', sectionId],
    `/school/sections/${sectionId}/students`,
    {
      status: 'active',
      parent: '',
    },
  )
  const [selected, setSelected] = useState<string[]>([])
  const [roll, setRoll] = useState('')
  const [name, setName] = useState('')
  const [addError, setAddError] = useState<string | null>(null)
  const [editing, setEditing] = useState<Student | null>(null)
  const [editRoll, setEditRoll] = useState('')
  const [editName, setEditName] = useState('')
  const [importing, setImporting] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [printing, setPrinting] = useState(false)
  const [includeActive, setIncludeActive] = useState(false)

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['students', sectionId] })
    await queryClient.invalidateQueries({ queryKey: ['sections'] })
  }
  const onError = (err: Error) => toast(err.message, 'error')

  const add = useMutation({
    mutationFn: () =>
      api<Student>(`/school/sections/${sectionId}/students`, {
        method: 'POST',
        json: { roll_number: roll, full_name: name },
      }),
    onSuccess: async (s) => {
      await refresh()
      setRoll('')
      setName('')
      setAddError(null)
      toast(`${s.full_name} added. Print their login slip to give to the parent.`)
    },
    onError: (err) => setAddError(err.message),
  })
  const update = useMutation({
    mutationFn: (body: Record<string, string>) =>
      api(`/school/students/${editing!.id}`, { method: 'PATCH', json: body }),
    onSuccess: async () => {
      await refresh()
      setEditing(null)
    },
    onError,
  })
  const setStatus = useMutation({
    mutationFn: (s: Student) =>
      api(`/school/students/${s.id}`, {
        method: 'PATCH',
        json: { status: s.status === 'active' ? 'left' : 'active' },
      }),
    onSuccess: async (_, s) => {
      await refresh()
      setSelected((cur) => cur.filter((x) => x !== s.id))
      toast(
        s.status === 'active'
          ? `${s.full_name} marked as left the school.`
          : `${s.full_name} is back in the class.`,
      )
    },
    onError,
  })
  const upload = useMutation({
    mutationFn: () => {
      const form = new FormData()
      form.append('file', file!)
      return api<ImportResult>(`/school/sections/${sectionId}/students/import`, {
        method: 'POST',
        form,
      })
    },
    onSuccess: async (result) => {
      await refresh()
      setImportResult(result)
    },
    onError,
  })
  const print = useMutation({
    mutationFn: () =>
      downloadFile(
        `/school/sections/${sectionId}/parent-slips`,
        {
          method: 'POST',
          json: {
            student_ids: selected.length ? selected : null,
            include_active_parents: includeActive,
          },
        },
        `parent-logins-${label}.pdf`,
      ),
    onSuccess: async () => {
      await refresh()
      setPrinting(false)
      setSelected([])
      toast('Login slips downloaded. Print them and hand each slip to the parent.')
    },
    onError,
  })

  const pageItems = table.query.data?.items ?? []
  const selectable = pageItems.filter((s) => s.status === 'active')
  const allOnPage = selectable.length > 0 && selectable.every((s) => selected.includes(s.id))

  return (
    <>
      {canManage && (
        <Panel className="mb-4 p-4">
          <h2 className="mb-3 font-semibold">Add a student to {label}</h2>
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              add.mutate()
            }}
          >
            <Field label="Roll no." htmlFor="roll" className="w-28">
              <Input id="roll" value={roll} onChange={(e) => setRoll(e.target.value)} />
            </Field>
            <Field label="Full name" htmlFor="sname" className="min-w-56 flex-1">
              <Input id="sname" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Button
              type="submit"
              disabled={!roll.trim() || name.trim().length < 2 || add.isPending}
            >
              <Plus size={16} aria-hidden /> Add
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setFile(null)
                setImportResult(null)
                setImporting(true)
              }}
            >
              <Upload size={16} aria-hidden /> Import from CSV
            </Button>
          </form>
          {addError && (
            <div className="mt-3">
              <FormError message={addError} />
            </div>
          )}
        </Panel>
      )}

      {canManage && (
        <Toolbar>
          {selected.length > 0 && (
            <span className="text-sm text-muted">
              {selected.length} selected{' '}
              <button
                className="text-ink underline underline-offset-4"
                onClick={() => setSelected([])}
              >
                Clear
              </button>
            </span>
          )}
          <Button
            className="ml-auto"
            variant="secondary"
            onClick={() => {
              setIncludeActive(false)
              setPrinting(true)
            }}
          >
            <Printer size={16} aria-hidden />{' '}
            {selected.length
              ? `Print ${selected.length} login slips`
              : 'Print login slips for the class'}
          </Button>
        </Toolbar>
      )}

      <Panel>
        <TableControls
          search={table.search}
          onSearch={table.setSearch}
          placeholder="Search by name or roll number"
        >
          <FilterSelect
            label="Status"
            value={table.filters.status}
            onChange={(v) => table.setFilter('status', v)}
            options={[
              ['active', 'In the class'],
              ['left', 'Left the school'],
              ['all', 'Everyone'],
            ]}
          />
          {canManage && (
            <FilterSelect
              label="Parent login"
              value={table.filters.parent}
              onChange={(v) => table.setFilter('parent', v)}
              options={[
                ['', 'Any parent login'],
                ['logged_in', 'Parent logged in'],
                ['not_logged_in', 'Slip not used yet'],
              ]}
            />
          )}
        </TableControls>
        <TableBody
          query={table.query}
          onPage={table.setPage}
          isFiltered={table.isFiltered}
          emptyTitle={`No students in ${label} yet`}
          emptyText={
            canManage
              ? 'Add them one by one above, or import a CSV file.'
              : 'The class teacher adds the students.'
          }
        >
          {(items) => (
            <Table>
              <thead>
                <tr>
                  {canManage && (
                    <Th className="w-10">
                      <input
                        type="checkbox"
                        aria-label="Select everyone on this page"
                        title="Select everyone on this page"
                        checked={allOnPage}
                        onChange={(e) =>
                          setSelected((cur) =>
                            e.target.checked
                              ? [...new Set([...cur, ...selectable.map((s) => s.id)])]
                              : cur.filter((id) => !selectable.some((s) => s.id === id)),
                          )
                        }
                      />
                    </Th>
                  )}
                  <Th className="w-24">Roll no.</Th>
                  <Th>Name</Th>
                  {canManage && <Th className="w-72">Parent login</Th>}
                  {canManage && <Th className="w-56 text-right">Actions</Th>}
                </tr>
              </thead>
              <tbody>
                {items.map((s) => (
                  <tr key={s.id} className={s.status === 'left' ? 'opacity-60' : ''}>
                    {canManage && (
                      <Td>
                        {s.status === 'active' && (
                          <input
                            type="checkbox"
                            aria-label={`Select ${s.full_name}`}
                            checked={selected.includes(s.id)}
                            onChange={(e) =>
                              setSelected((cur) =>
                                e.target.checked ? [...cur, s.id] : cur.filter((x) => x !== s.id),
                              )
                            }
                          />
                        )}
                      </Td>
                    )}
                    <Td className="font-medium">{s.roll_number}</Td>
                    <Td className="max-w-80">
                      <div className="flex items-center gap-2">
                        <Truncate text={s.full_name} />
                        {s.status === 'left' && <Badge>Left school</Badge>}
                      </div>
                    </Td>
                    {canManage && (
                      <Td>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs">{s.parent_username}</span>
                          {s.parent_has_logged_in ? (
                            <Badge tone="ok">Logged in</Badge>
                          ) : (
                            <Badge>Slip not used yet</Badge>
                          )}
                        </div>
                      </Td>
                    )}
                    {canManage && (
                      <Td>
                        <Actions>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditRoll(s.roll_number)
                              setEditName(s.full_name)
                              setEditing(s)
                            }}
                          >
                            <Pencil size={14} aria-hidden /> Edit
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setStatus.mutate(s)}>
                            {s.status === 'active' ? 'Left school' : 'Restore'}
                          </Button>
                        </Actions>
                      </Td>
                    )}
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
        title="Edit student"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => update.mutate({ roll_number: editRoll, full_name: editName })}
              disabled={!editRoll.trim() || editName.trim().length < 2 || update.isPending}
            >
              Save
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-[7rem_1fr] gap-3">
          <Field label="Roll no." htmlFor="eroll">
            <Input id="eroll" value={editRoll} onChange={(e) => setEditRoll(e.target.value)} />
          </Field>
          <Field label="Full name" htmlFor="ename">
            <Input id="ename" value={editName} onChange={(e) => setEditName(e.target.value)} />
          </Field>
        </div>
      </Dialog>

      <Dialog
        open={importing}
        onClose={() => setImporting(false)}
        title={`Import students into ${label}`}
        wide
        footer={
          importResult ? (
            <Button onClick={() => setImporting(false)}>Done</Button>
          ) : (
            <>
              <Button variant="secondary" onClick={() => setImporting(false)}>
                Cancel
              </Button>
              <Button onClick={() => upload.mutate()} disabled={!file || upload.isPending}>
                {upload.isPending ? 'Importing...' : 'Import'}
              </Button>
            </>
          )
        }
      >
        {importResult ? (
          <div className="space-y-3 text-sm">
            <p className="font-medium">{importResult.created} students added.</p>
            {importResult.errors.length > 0 && (
              <div className="rounded-md bg-mark-soft p-3 text-mark">
                <p className="mb-1 font-medium">{importResult.errors.length} rows were skipped:</p>
                <ul className="list-disc space-y-0.5 pl-5">
                  {importResult.errors.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3 text-sm">
            <p className="text-muted">
              In Excel or Google Sheets, make two columns with these exact headings in the first
              row, then save as CSV:
            </p>
            <pre className="rounded-md bg-ink-soft p-3 font-mono text-xs">
              roll_number,full_name{'\n'}1,Anitha R{'\n'}2,Bala S
            </pre>
            <FilePicker
              file={file}
              onChange={setFile}
              accept=".csv,text/csv"
              hint="CSV file with roll_number and full_name, up to 200 students"
            />
          </div>
        )}
      </Dialog>

      <Dialog
        open={printing}
        onClose={() => setPrinting(false)}
        title="Print parent login slips"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPrinting(false)}>
              Cancel
            </Button>
            <Button onClick={() => print.mutate()} disabled={print.isPending}>
              <Printer size={16} aria-hidden />{' '}
              {print.isPending ? 'Preparing...' : 'Download slips'}
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm">
          <p>
            {selected.length
              ? `For the ${selected.length} selected students`
              : `For every student in ${label}`}
            , a new temporary password is created and printed on a slip, 8 slips per A4 page.
          </p>
          <p className="text-muted">
            Parents who already chose their own password are skipped, so their login keeps working.
            Previous unused slips stop working.
          </p>
          <label className="flex items-start gap-2">
            <input
              type="checkbox"
              className="mt-1"
              checked={includeActive}
              onChange={(e) => setIncludeActive(e.target.checked)}
            />
            <span>
              Also reset parents who already logged in (for a parent who forgot their password)
            </span>
          </label>
        </div>
      </Dialog>
    </>
  )
}
