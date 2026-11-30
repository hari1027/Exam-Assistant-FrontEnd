import { Badge } from '@/components/ui/misc'
import type { BookStatus as Status } from '@/lib/types'

const LABELS: Record<Status, string> = {
  queued: 'Waiting',
  processing: 'Reading',
  ready: 'Ready',
  failed: 'Failed',
}

/** Status badge, plus a progress bar while the book is being read. */
export function BookStatus({ status, progress }: { status: Status; progress: number }) {
  const busy = status === 'queued' || status === 'processing'
  return (
    <div className="flex min-w-32 flex-col gap-1">
      <Badge tone={status === 'ready' ? 'ok' : status === 'failed' ? 'mark' : 'ink'}>
        {LABELS[status]}
        {status === 'processing' ? ` ${progress}%` : ''}
      </Badge>
      {busy && (
        <div className="h-1 w-full overflow-hidden rounded bg-line" aria-hidden>
          <div
            className="h-full bg-ink transition-[width] duration-500"
            style={{ width: `${Math.max(3, progress)}%` }}
          />
        </div>
      )}
    </div>
  )
}
