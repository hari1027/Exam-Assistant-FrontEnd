import { useQuery } from '@tanstack/react-query'
import { ZoomIn } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Dialog } from '@/components/ui/dialog'
import { ErrorNote } from '@/components/ui/misc'
import { apiRaw } from '@/lib/api'

/**
 * A picture of one textbook page. Fetched with the login token (a plain <img>
 * can't send it), then shown from memory. Click it to see a sharper, larger view.
 */
function useBlobUrl(path: string, enabled = true) {
  const blob = useQuery({
    queryKey: ['page-image', path],
    queryFn: async () => (await apiRaw(path)).blob(),
    staleTime: 60 * 60 * 1000,
    enabled,
  })
  const url = useMemo(() => (blob.data ? URL.createObjectURL(blob.data) : null), [blob.data])
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )
  return { url, isError: blob.isError, error: blob.error }
}

export function PageImage({
  basePath,
  page,
  alt,
}: {
  basePath: string
  page: number
  alt: string
}) {
  const [zoomed, setZoomed] = useState(false)
  const preview = useBlobUrl(`${basePath}/pages/${page}/image?width=800`)
  const large = useBlobUrl(`${basePath}/pages/${page}/image?width=1400`, zoomed)

  if (preview.isError) return <ErrorNote error={preview.error} />
  return (
    <>
      {preview.url ? (
        <button
          onClick={() => setZoomed(true)}
          className="group relative block w-full overflow-hidden rounded-md border border-line bg-white"
          title="Click to see a larger view"
        >
          <img src={preview.url} alt={alt} className="block h-auto w-full" />
          <span className="absolute right-2 bottom-2 flex items-center gap-1 rounded bg-black/60 px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">
            <ZoomIn size={14} aria-hidden /> Larger view
          </span>
        </button>
      ) : (
        <div
          className="aspect-[1/1.41] w-full animate-pulse rounded-md bg-line"
          role="status"
          aria-label="Loading the page"
        />
      )}
      <Dialog open={zoomed} onClose={() => setZoomed(false)} title={alt} wide>
        {large.url ? (
          <img
            src={large.url}
            alt={alt}
            className="h-auto w-full rounded border border-line bg-white"
          />
        ) : large.isError ? (
          <ErrorNote error={large.error} />
        ) : (
          <div className="aspect-[1/1.41] w-full animate-pulse rounded-md bg-line" />
        )}
      </Dialog>
    </>
  )
}
