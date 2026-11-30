import { useQuery } from '@tanstack/react-query'

import { PageHeader } from '@/components/layout/PageHeader'
import { ErrorNote, Panel, Spinner } from '@/components/ui/misc'
import { api, getHealth } from '@/lib/api'
import type { Overview } from '@/lib/types'
import { cn } from '@/lib/utils'

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-line bg-surface p-4">
      <div className="text-3xl font-semibold text-text">{value.toLocaleString('en-IN')}</div>
      <div className="mt-1 text-sm text-muted">{label}</div>
    </div>
  )
}

export function OverviewPage() {
  const overview = useQuery({
    queryKey: ['overview'],
    queryFn: () => api<Overview>('/admin/overview'),
  })
  const health = useQuery({ queryKey: ['health'], queryFn: getHealth })

  return (
    <>
      <PageHeader title="Overview">
        Every school on the platform. Student marks and papers stay private to each school.
      </PageHeader>
      {overview.isPending ? (
        <Spinner />
      ) : overview.isError ? (
        <ErrorNote error={overview.error} />
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Stat label="Active schools" value={overview.data.schools_active} />
          <Stat label="Suspended schools" value={overview.data.schools_suspended} />
          <Stat label="School admins" value={overview.data.school_admins} />
          <Stat label="Teachers" value={overview.data.teachers} />
          <Stat label="Parent logins" value={overview.data.parents} />
          <Stat label="Students" value={overview.data.students} />
        </div>
      )}
      <Panel className="mt-6 max-w-md p-4">
        <h2 className="mb-2 font-semibold">System status</h2>
        <p className="text-sm">
          Database:{' '}
          <span className={cn(health.data?.database === 'ok' ? 'text-ok' : 'text-mark')}>
            {health.isPending
              ? 'checking...'
              : health.data?.database === 'ok'
                ? 'connected'
                : 'not connected'}
          </span>
        </p>
      </Panel>
    </>
  )
}
