import { isRouteErrorResponse, useRouteError } from 'react-router'

/** Shown instead of a blank page or a raw developer error when a page fails. */
export function RouteError() {
  const error = useRouteError()
  const notFound = isRouteErrorResponse(error) && error.status === 404
  const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
  return (
    <div className="grid min-h-full place-items-center bg-paper p-6 text-text">
      <div className="w-full max-w-md rounded-lg border border-line bg-surface p-6 shadow-sm">
        <h1 className="text-lg font-semibold">
          {notFound ? 'Page not found' : 'Something went wrong on this page'}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {notFound
            ? 'This address does not exist in Exam Assistant.'
            : 'Your work is saved. Reload the page to continue; if it happens again, send the details below to support.'}
        </p>
        <div className="mt-4 flex gap-2">
          <button
            className="rounded-md bg-ink px-4 py-2 text-sm font-medium text-white"
            onClick={() => window.location.reload()}
          >
            Reload
          </button>
          <a href="/" className="rounded-md border border-field px-4 py-2 text-sm font-medium">
            Go to the start page
          </a>
        </div>
        {!notFound && (
          <details className="mt-4 text-xs text-muted">
            <summary>Technical details</summary>
            <pre className="mt-2 overflow-x-auto whitespace-pre-wrap">{detail}</pre>
          </details>
        )}
      </div>
    </div>
  )
}
