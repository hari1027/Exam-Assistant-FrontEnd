/**
 * Cloudflare Pages Function: forwards every /api/* request to the FastAPI backend,
 * so the browser only ever talks to the app's own address (first-party cookies).
 * Set BACKEND_URL in the Cloudflare Pages project settings, e.g. https://your-api.onrender.com
 * Used only in production; in development Vite's proxy does the same job.
 */
interface Env {
  BACKEND_URL: string
}

export const onRequest = async ({ request, env }: { request: Request; env: Env }) => {
  const url = new URL(request.url)
  const target = new URL(url.pathname + url.search, env.BACKEND_URL)
  return fetch(new Request(target, request))
}
