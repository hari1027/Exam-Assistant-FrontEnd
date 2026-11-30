import { useIsFetching } from '@tanstack/react-query'
import { LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'

import { useSaving } from '@/hooks/useSaving'

/** A value that turns true only after `ms`, so quick requests don't flash. */
function useDelayed(active: boolean, ms: number) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (!active) return
    const timer = setTimeout(() => setShown(true), ms)
    return () => {
      clearTimeout(timer)
      setShown(false)
    }
  }, [active, ms])
  return shown && active
}

/**
 * - Any request running: a thin moving bar along the top of the screen.
 * - Any save running: a translucent "Saving..." cover that also prevents
 *   double clicks while it finishes.
 */
export function GlobalLoading() {
  const fetching = useIsFetching() > 0
  const mutating = useSaving()
  const showBar = useDelayed(fetching || mutating, 150)
  const showCover = useDelayed(mutating, 300)

  return (
    <>
      {showBar && (
        <div
          className="fixed inset-x-0 top-0 z-[60] h-0.5 overflow-hidden bg-ink-soft"
          role="progressbar"
          aria-label="Loading"
        >
          <div className="loading-bar h-full w-2/5 bg-ink" />
        </div>
      )}
      {showCover && (
        <div
          className="fixed inset-0 z-[55] grid place-items-center bg-paper/50 backdrop-blur-[1px]"
          aria-live="polite"
        >
          <div className="flex items-center gap-2 rounded-md border border-line bg-surface px-4 py-3 text-sm shadow-lg">
            <LoaderCircle size={18} className="animate-spin text-ink" aria-hidden />
            Saving...
          </div>
        </div>
      )}
    </>
  )
}
