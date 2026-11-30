import { Link } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { StatusBadge } from '@/components/papers/PaperBits'
import { FilterSelect, TableBody, TableControls } from '@/components/table/TableKit'
import { useTable } from '@/components/table/useTable'
import { Panel, Table, Td, Th, Truncate } from '@/components/ui/misc'
import type { PaperListItem } from '@/lib/types'

export function ApprovalsPage() {
  const table = useTable<PaperListItem>(['papers', 'list'], '/school/papers', {
    status: 'submitted',
  })
  return (
    <>
      <PageHeader title="Question paper approvals">
        Papers submitted by their setters. Approve them, or return them with your comments.
      </PageHeader>
      <Panel>
        <TableControls search={table.search} onSearch={table.setSearch} placeholder="Search">
          <FilterSelect
            label="Status"
            value={table.filters.status}
            onChange={(v) => table.setFilter('status', v)}
            options={[
              ['submitted', 'Waiting for approval'],
              ['returned', 'Returned'],
              ['approved', 'Approved'],
              ['draft', 'Being prepared'],
              ['', 'All papers'],
            ]}
          />
        </TableControls>
        <TableBody
          query={table.query}
          onPage={table.setPage}
          isFiltered={false}
          emptyTitle="Nothing here"
          emptyText="Submitted papers appear here for your approval."
        >
          {(items) => (
            <Table>
              <thead>
                <tr>
                  <Th>Exam</Th>
                  <Th className="w-44">Paper setter</Th>
                  <Th className="w-32">Submitted</Th>
                  <Th className="w-48">Status</Th>
                  <Th className="w-24 text-right">Action</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id}>
                    <Td className="max-w-96">
                      <Truncate text={p.title} className="font-medium" />
                    </Td>
                    <Td>{p.setter_name ?? '-'}</Td>
                    <Td className="text-muted">
                      {p.submitted_at
                        ? new Date(p.submitted_at).toLocaleDateString('en-IN', {
                            dateStyle: 'medium',
                          })
                        : '-'}
                    </Td>
                    <Td>
                      <StatusBadge status={p.status} />
                    </Td>
                    <Td className="text-right">
                      <Link
                        to={`/school/papers/${p.id}`}
                        className="font-medium text-ink underline underline-offset-4"
                      >
                        Open
                      </Link>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </TableBody>
      </Panel>
    </>
  )
}
