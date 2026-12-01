/**
 * Cloudflare Worker for the Exam Assistant frontend.
 *
 * - /api/* is forwarded to the FastAPI backend (BACKEND_URL), so the browser only ever
 *   talks to this one address: the login cookie stays first-party, and answers that
 *   stream (book chat) pass straight through.
 * - Everything else is the React app (static files; unknown paths get index.html).
 *
 * Set BACKEND_URL in the Worker's Settings -> Variables and Secrets,
 * e.g. https://140-245-1-2.sslip.io  (no slash at the end).
 * In development Vite's proxy does the same job; this file is used only when deployed.
 */
interface Env {
  BACKEND_URL?: string
  ASSETS: { fetch: (request: Request) => Promise<Response> }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      if (!env.BACKEND_URL) {
        return Response.json(
          { detail: 'The server address (BACKEND_URL) is not set in Cloudflare.' },
          { status: 503 },
        )
      }
      const target = new URL(url.pathname + url.search, env.BACKEND_URL)
      return fetch(new Request(target, request))
    }
    return env.ASSETS.fetch(request)
  },
}
