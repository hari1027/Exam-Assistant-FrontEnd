/** Pages that load only when opened (the chart library is large). */
import { Suspense, lazy, type ReactNode } from 'react'

import { Spinner } from '@/components/ui/misc'

// The chart pages load only when opened (the chart library is large), so logging in
// and everyday pages stay fast, especially for parents on phones.
export const SchoolDashboardPage = lazy(() =>
  import('@/pages/analytics/SchoolDashboardPage').then((m) => ({ default: m.SchoolDashboardPage })),
)
export const TeacherAnalyticsPage = lazy(() =>
  import('@/pages/analytics/TeacherAnalyticsPage').then((m) => ({
    default: m.TeacherAnalyticsPage,
  })),
)
export const ClassResultsPage = lazy(() =>
  import('@/pages/analytics/ClassResultsPage').then((m) => ({ default: m.ClassResultsPage })),
)
export const ClassResultsListPage = lazy(() =>
  import('@/pages/analytics/ClassResultsPage').then((m) => ({ default: m.ClassResultsListPage })),
)
export const ParentHomePage = lazy(() =>
  import('@/pages/parent/ParentHomePage').then((m) => ({ default: m.ParentHomePage })),
)
/** Shows a spinner while a page that loads on demand arrives. */
export function Later({ children }: { children: ReactNode }) {
  return <Suspense fallback={<Spinner />}>{children}</Suspense>
}
