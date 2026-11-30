/**
 * The one place the app talks to the backend.
 *
 * - The access token lives only in memory (never in localStorage), so a
 *   malicious script cannot read a saved copy.
 * - The refresh token is an httpOnly cookie the browser sends to /api/auth.
 * - When a request gets 401, the client refreshes once (shared by every
 *   request that failed at the same moment) and retries.
 */
import type { TokenResponse } from '@/lib/types'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

let accessToken: string | null = null
let refreshing: Promise<TokenResponse | null> | null = null
let onRefreshed: (session: TokenResponse) => void = () => {}
let onSessionEnded: () => void = () => {}

export function setAccessToken(token: string | null) {
  accessToken = token
}

/** Called by the auth provider so the client can report session changes. */
export function connectSession(handlers: {
  refreshed: (session: TokenResponse) => void
  ended: () => void
}) {
  onRefreshed = handlers.refreshed
  onSessionEnded = handlers.ended
}

/** Turns FastAPI's error bodies (a string, or a list of field errors) into one message. */
async function errorMessage(response: Response): Promise<string> {
  try {
    const body = await response.json()
    if (typeof body?.detail === 'string') return body.detail
    if (Array.isArray(body?.detail)) {
      return body.detail
        .map((e: { msg?: string; loc?: unknown[] }) => {
          const field = Array.isArray(e.loc) ? String(e.loc.at(-1) ?? '') : ''
          const msg = (e.msg ?? 'is not valid').replace(/^Value error, /, '')
          return field && field !== 'body' ? `${field.replace(/_/g, ' ')}: ${msg}` : msg
        })
        .join(' ')
    }
  } catch {
    /* not JSON */
  }
  if (response.status >= 500) return 'The server had a problem. Try again in a moment.'
  return `Request failed (${response.status}).`
}

/** Single shared refresh: every caller waits for the same request. */
export function refreshSession(): Promise<TokenResponse | null> {
  refreshing ??= (async () => {
    try {
      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
        headers: { 'X-Requested-With': 'fetch' },
      })
      if (!response.ok) return null
      const session = (await response.json()) as TokenResponse
      accessToken = session.access_token
      onRefreshed(session)
      return session
    } catch {
      return null
    } finally {
      refreshing = null
    }
  })()
  return refreshing
}

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  json?: unknown
  form?: FormData
  /** false: don't cover the screen while this runs (it shows its own progress). */
  blocking?: boolean
}

async function send(path: string, options: Options): Promise<Response> {
  const headers: Record<string, string> = { 'X-Requested-With': 'fetch' }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  if (options.json !== undefined) headers['Content-Type'] = 'application/json'
  return fetch(`/api${path}`, {
    method: options.method ?? 'GET',
    credentials: 'include',
    headers,
    body: options.form ?? (options.json !== undefined ? JSON.stringify(options.json) : undefined),
  })
}

// Saves in progress (any request that isn't a GET). Screens subscribe to this
// to block the page, including dialogs, until every save has finished.
let savesInFlight = 0
const saveListeners = new Set<() => void>()
const setSaves = (n: number) => {
  savesInFlight = n
  saveListeners.forEach((listener) => listener())
}
export const subscribeSaves = (listener: () => void) => {
  saveListeners.add(listener)
  return () => {
    saveListeners.delete(listener)
  }
}
export const getSavesInFlight = () => savesInFlight

/** Sends a request and returns the raw response (used for file downloads). */
export async function apiRaw(path: string, options: Options = {}): Promise<Response> {
  const isSave = (options.method ?? 'GET') !== 'GET' && options.blocking !== false
  if (isSave) setSaves(savesInFlight + 1)
  try {
    return await sendWithRefresh(path, options)
  } finally {
    if (isSave) setSaves(savesInFlight - 1)
  }
}

async function sendWithRefresh(path: string, options: Options): Promise<Response> {
  let response = await send(path, options)
  if (response.status === 401 && !path.startsWith('/auth/')) {
    const session = await refreshSession()
    if (!session) {
      onSessionEnded()
      throw new ApiError(401, 'Your session has ended. Please log in again.')
    }
    response = await send(path, options)
  }
  if (!response.ok) throw new ApiError(response.status, await errorMessage(response))
  return response
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const response = await apiRaw(path, options)
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

/** Downloads a file response (for example a PDF) with the browser's save dialog. */
export async function downloadFile(path: string, options: Options, fallbackName: string) {
  const response = await apiRaw(path, options)
  const disposition = response.headers.get('Content-Disposition') ?? ''
  const name = /filename="([^"]+)"/.exec(disposition)?.[1] ?? fallbackName
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export type Health = { status: string; app: string; environment: string; database: string }
export const getHealth = () => api<Health>('/health')

/**
 * Sends a request whose answer arrives bit by bit (Server-Sent Events) and calls
 * onEvent for each `data: {...}` event. Handles an expired login like api() does.
 * Pass an AbortSignal to stop it.
 */
export async function apiStream(
  path: string,
  json: unknown,
  onEvent: (event: Record<string, unknown>) => void,
  signal?: AbortSignal,
): Promise<void> {
  const open = () =>
    fetch(`/api${path}`, {
      method: 'POST',
      credentials: 'include',
      signal,
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'fetch',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify(json),
    })
  let response = await open()
  if (response.status === 401) {
    if (!(await refreshSession())) {
      onSessionEnded()
      throw new ApiError(401, 'Your session has ended. Please log in again.')
    }
    response = await open()
  }
  if (!response.ok || !response.body)
    throw new ApiError(response.status, await errorMessage(response))

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const events = buffer.split('\n\n')
    buffer = events.pop() ?? '' // the last part may be incomplete
    for (const event of events) {
      const line = event.split('\n').find((l) => l.startsWith('data: '))
      if (line) onEvent(JSON.parse(line.slice(6)))
    }
  }
}
