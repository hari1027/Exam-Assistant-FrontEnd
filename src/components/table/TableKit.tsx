import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/field'
import { EmptyState, ErrorNote, Spinner } from '@/components/ui/misc'
import type { Page } from '@/lib/types'
import { cn } from '@/lib/utils'

/** Search box plus filter dropdowns above a table. */
export function TableControls({
  search,
  onSearch,
  placeholder,
  children,
}: {
  search: string
  onSearch: (value: string) => void
  placeholder: string
  children?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
      <div className="relative min-w-56 flex-1">
        <Search
          size={16}
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
          aria-hidden
        />
        <Input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="pl-9"
        />
      </div>
      {children}
    </div>
  )
}

export function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: [string, string][]
}) {
  return (
    <Select
      aria-label={label}
      title={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-auto min-w-40"
    >
      {options.map(([v, text]) => (
        <option key={v} value={v}>
          {text}
        </option>
      ))}
    </Select>
  )
}

/** The "Page [ 3 ] of 7" box: type a number and press Enter (or leave the box). */
function PageBox({
  page,
  pages,
  onPage,
}: {
  page: number
  pages: number
  onPage: (page: number) => void
}) {
  const [typed, setTyped] = useState(String(page))
  const go = () => {
    const n = Math.min(pages, Math.max(1, Number.parseInt(typed, 10) || 1))
    setTyped(String(n))
    if (n !== page) onPage(n)
  }
  return (
    <label className="flex items-center gap-2 text-muted">
      Page
      <Input
        value={typed}
        inputMode="numeric"
        aria-label="Page number"
        className="h-8 w-14 px-2 text-center"
        onChange={(e) => setTyped(e.target.value.replace(/\D/g, ''))}
        onBlur={go}
        onKeyDown={(e) => e.key === 'Enter' && go()}
      />
      of {pages}
    </label>
  )
}

/** Previous / page box / Next, with "Showing 11–20 of 57". */
export function Pagination({
  data,
  onPage,
}: {
  data: Page<unknown>
  onPage: (page: number) => void
}) {
  if (data.total === 0) return null
  const from = (data.page - 1) * data.page_size + 1
  const to = Math.min(data.total, data.page * data.page_size)
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm">
      <span className="text-muted">
        Showing {from}–{to} of {data.total}
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPage(data.page - 1)}
          disabled={data.page <= 1}
        >
          <ChevronLeft size={16} aria-hidden /> Previous
        </Button>
        {/* key: the box resets to the real page whenever the page changes */}
        <PageBox key={data.page} page={data.page} pages={data.pages} onPage={onPage} />
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPage(data.page + 1)}
          disabled={data.page >= data.pages}
        >
          Next <ChevronRight size={16} aria-hidden />
        </Button>
      </div>
    </div>
  )
}

/** Loading, error and empty states around a table body, plus the pagination bar. */
export function TableBody<T>({
  query,
  onPage,
  isFiltered,
  emptyTitle,
  emptyText,
  children,
}: {
  query: {
    isPending: boolean
    isError: boolean
    error: unknown
    data?: Page<T>
    isFetching: boolean
  }
  onPage: (page: number) => void
  isFiltered: boolean
  emptyTitle: string
  emptyText?: ReactNode
  children: (items: T[]) => ReactNode
}) {
  if (query.isPending) return <Spinner />
  if (query.isError || !query.data) return <ErrorNote error={query.error} />
  if (query.data.total === 0) {
    return isFiltered ? (
      <EmptyState title="Nothing matches">Try other words or clear the filters.</EmptyState>
    ) : (
      <EmptyState title={emptyTitle}>{emptyText}</EmptyState>
    )
  }
  return (
    <div className={cn('transition-opacity', query.isFetching && 'opacity-60')}>
      {children(query.data.items)}
      <Pagination data={query.data as Page<unknown>} onPage={onPage} />
    </div>
  )
}

/** Right-aligned action buttons that line up with the "Actions" heading. */
export function Actions({ children }: { children: ReactNode }) {
  return (
    <div className="-mr-2 flex items-center justify-end gap-1 whitespace-nowrap">{children}</div>
  )
}
