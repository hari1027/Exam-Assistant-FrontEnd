import { useQuery } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'

import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { getHealth } from '@/lib/api'
import { cn } from '@/lib/utils'

function StatusRow({ label, ok, detail }: { label: string; ok: boolean; detail: string }) {
  return (
    <div className="flex items-center justify-between border-b border-line py-3 last:border-0">
      <span className="text-text">{label}</span>
      <span className={cn('flex items-center gap-2 text-sm', ok ? 'text-ok' : 'text-mark')}>
        <span className={cn('h-2 w-2 rounded-full', ok ? 'bg-ok' : 'bg-mark')} aria-hidden />
        {detail}
      </span>
    </div>
  )
}

export function HomePage() {
  const health = useQuery({ queryKey: ['health'], queryFn: getHealth, retry: 1 })

  const apiOk = health.isSuccess
  const dbOk = health.data?.database === 'ok'

  return (
    <>
      <PageHeader title="Welcome to Exam Assistant">
        Question papers, fair AI-assisted marking and results for your school, in one place.
      </PageHeader>

      <section className="max-w-xl rounded-md border border-line bg-surface p-5">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold text-text">System status</h2>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => health.refetch()}
            disabled={health.isFetching}
          >
            <RefreshCw size={14} className={cn(health.isFetching && 'animate-spin')} aria-hidden />
            Check again
          </Button>
        </div>

        {health.isPending ? (
          <p className="py-3 text-sm text-muted">Checking the server...</p>
        ) : (
          <>
            <StatusRow
              label="Server"
              ok={apiOk}
              detail={apiOk ? 'Connected' : 'Not reachable. Is the backend running on port 8000?'}
            />
            <StatusRow
              label="Database"
              ok={dbOk}
              detail={
                dbOk ? 'Connected' : apiOk ? 'Not connected. Check DATABASE_URL in backend/.env' : 'Unknown'
              }
            />
          </>
        )}
      </section>
    </>
  )
}
