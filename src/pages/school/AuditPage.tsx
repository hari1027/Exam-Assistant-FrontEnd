import { ChevronDown, ChevronRight } from 'lucide-react'
import { Fragment, useState } from 'react'

import { PageHeader } from '@/components/layout/PageHeader'
import { FilterSelect, TableBody, TableControls } from '@/components/table/TableKit'
import { useTable } from '@/components/table/useTable'
import { Input } from '@/components/ui/field'
import { Badge, Panel, Table, Td, Th, Truncate, formatDate } from '@/components/ui/misc'
import type { AuditEntry } from '@/lib/types'

const CATEGORIES: [string, string][] = [
  ['', 'Everything'],
  ['teacher', 'Teachers'],
  ['student', 'Students and parent logins'],
  ['marks', 'Marks'],
  ['class', 'Classes and assignments'],
  ['subject', 'Subjects'],
  ['year', 'Academic years'],
  ['account', 'Accounts and passwords'],
]
const CATEGORY_NAMES: Record<string, string> = {
  teacher: 'Teacher',
  student: 'Student',
  class: 'Class',
  subject: 'Subject',
  year: 'Year',
  account: 'Account',
  other: 'Other',
}

function Details({ entry }: { entry: AuditEntry }) {
  return (
    <div className="grid gap-4 bg-paper px-4 py-4 text-sm md:grid-cols-[1fr_16rem]">
      <div>
        <h3 className="mb-2 font-medium">What changed</h3>
        {entry.changes.length === 0 ? (
          <p className="text-muted">The description above has the full details.</p>
        ) : (
          <table className="w-full border-collapse">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="py-1 pr-4 font-semibold">Field</th>
                <th className="py-1 pr-4 font-semibold">Before</th>
                <th className="py-1 font-semibold">After</th>
              </tr>
            </thead>
            <tbody>
              {entry.changes.map((c) => (
                <tr key={c.field} className="border-t border-line">
                  <td className="py-1.5 pr-4 font-medium">{c.field}</td>
                  <td className="py-1.5 pr-4 text-muted">{c.before ?? '-'}</td>
                  <td className="py-1.5">{c.after ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <dl className="grid grid-cols-[auto_1fr] content-start gap-x-3 gap-y-1">
        <dt className="text-muted">By</dt>
        <dd>
          {entry.actor_name}
          {entry.actor_username && (
            <span className="block font-mono text-xs text-muted">{entry.actor_username}</span>
          )}
        </dd>
        <dt className="text-muted">When</dt>
        <dd>
          {new Date(entry.created_at).toLocaleString('en-IN', {
            dateStyle: 'full',
            timeStyle: 'medium',
          })}
        </dd>
        <dt className="text-muted">From</dt>
        <dd className="font-mono text-xs">{entry.ip_address || 'Unknown'}</dd>
        <dt className="text-muted">Type</dt>
        <dd className="font-mono text-xs">{entry.action}</dd>
      </dl>
    </div>
  )
}

export function AuditPage() {
  const table = useTable<AuditEntry>(['audit'], '/school/audit', {
    category: '',
    date_from: '',
    date_to: '',
  })
  const [open, setOpen] = useState<string | null>(null)

  return (
    <>
      <PageHeader title="Activity log">
        Every change to accounts, classes and students: who made it, when, from where, and what
        changed.
      </PageHeader>
      <Panel>
        <TableControls
          search={table.search}
          onSearch={table.setSearch}
          placeholder="Search names, classes or people"
        >
          <FilterSelect
            label="Category"
            value={table.filters.category}
            onChange={(v) => table.setFilter('category', v)}
            options={CATEGORIES}
          />
          <label className="flex items-center gap-2 text-sm text-muted">
            From
            <Input
              type="date"
              className="w-40"
              value={table.filters.date_from}
              onChange={(e) => table.setFilter('date_from', e.target.value)}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-muted">
            To
            <Input
              type="date"
              className="w-40"
              value={table.filters.date_to}
              onChange={(e) => table.setFilter('date_to', e.target.value)}
            />
          </label>
        </TableControls>
        <TableBody
          query={table.query}
          onPage={table.setPage}
          isFiltered={table.isFiltered}
          emptyTitle="Nothing recorded yet"
        >
          {(items) => (
            <Table>
              <thead>
                <tr>
                  <Th className="w-10" />
                  <Th className="w-44">When</Th>
                  <Th className="w-28">Category</Th>
                  <Th>What happened</Th>
                  <Th className="w-48">Who</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((e) => {
                  const isOpen = open === e.id
                  return (
                    <Fragment key={e.id}>
                      <tr
                        className="cursor-pointer hover:bg-ink-soft"
                        onClick={() => setOpen(isOpen ? null : e.id)}
                        aria-expanded={isOpen}
                      >
                        <Td className="text-muted">
                          {isOpen ? (
                            <ChevronDown size={16} aria-label="Hide details" />
                          ) : (
                            <ChevronRight size={16} aria-label="Show details" />
                          )}
                        </Td>
                        <Td className="whitespace-nowrap text-muted">{formatDate(e.created_at)}</Td>
                        <Td>
                          <Badge tone="ink">{CATEGORY_NAMES[e.category] ?? 'Other'}</Badge>
                        </Td>
                        <Td className="max-w-md">
                          <Truncate text={e.summary} />
                        </Td>
                        <Td className="max-w-48">
                          <Truncate text={e.actor_name} />
                        </Td>
                      </tr>
                      {isOpen && (
                        <tr>
                          <td colSpan={5} className="border-b border-line p-0">
                            <Details entry={e} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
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
