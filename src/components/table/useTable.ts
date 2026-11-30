import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

import { api } from '@/lib/api'
import type { Page } from '@/lib/types'

export const PAGE_SIZE = 10

/**
 * State for a server-side table: page, search text and filters. Every change
 * asks the backend again; the search waits 300 ms after the last key press.
 */
export function useTable<T>(
  key: unknown[],
  path: string,
  initialFilters: Record<string, string> = {},
  enabled = true,
  /** Ask again every N ms while this returns a number (e.g. while a book is being read). */
  refetchInterval?: (data: Page<T> | undefined) => number | false,
) {
  const [page, setPage] = useState(1)
  const [search, setSearchNow] = useState('')
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState(initialFilters)

  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])

  const params = new URLSearchParams({ page: String(page), page_size: String(PAGE_SIZE) })
  if (q) params.set('q', q)
  Object.entries(filters).forEach(([k, v]) => v && params.set(k, v))
  const separator = path.includes('?') ? '&' : '?'

  const query = useQuery({
    queryKey: [...key, page, q, filters],
    queryFn: () => api<Page<T>>(`${path}${separator}${params}`),
    placeholderData: keepPreviousData, // keep showing the old page while the next loads
    enabled,
    refetchInterval: refetchInterval ? (q) => refetchInterval(q.state.data) : undefined,
  })

  return {
    query,
    page,
    setPage,
    search,
    setSearch: (value: string) => {
      setSearchNow(value)
      setPage(1)
    },
    filters,
    setFilter: (name: string, value: string) => {
      setFilters((f) => ({ ...f, [name]: value }))
      setPage(1)
    },
    isFiltered:
      !!q || Object.values(filters).some((v, i) => v !== Object.values(initialFilters)[i]),
  }
}
