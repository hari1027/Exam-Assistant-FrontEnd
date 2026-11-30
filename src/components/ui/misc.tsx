import { Check, Copy, LoaderCircle } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function Spinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 py-6 text-sm text-muted" role="status">
      <LoaderCircle size={18} className="animate-spin" aria-hidden />
      {label}
    </div>
  )
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-md border border-line bg-surface', className)}>
      {children}
    </section>
  )
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="px-5 py-10 text-center">
      <p className="font-medium text-text">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-sm text-muted">{children}</div>}
    </div>
  )
}

type Tone = 'ok' | 'muted' | 'mark' | 'ink'

export function Badge({ tone = 'muted', children }: { tone?: Tone; children: ReactNode }) {
  const tones: Record<Tone, string> = {
    ok: 'bg-ok/10 text-ok',
    muted: 'bg-line text-muted',
    mark: 'bg-mark-soft text-mark',
    ink: 'bg-ink-soft text-ink',
  }
  return (
    <span className={cn('inline-flex rounded px-2 py-0.5 text-xs font-medium', tones[tone])}>
      {children}
    </span>
  )
}

export function ErrorNote({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : 'Something went wrong.'
  return <p className="px-5 py-4 text-sm text-mark">{message}</p>
}

/** Table with consistent styling; wide tables scroll inside their panel on phones. */
export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[36rem] border-collapse text-sm">{children}</table>
    </div>
  )
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        'border-b border-line px-4 py-2.5 text-left text-xs font-semibold text-muted',
        className,
      )}
    >
      {children}
    </th>
  )
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <td className={cn('border-b border-line px-4 py-3 align-middle', className)}>{children}</td>
  )
}

/** Shows a temporary password once, with a copy button. */
export function OneTimePassword({ username, password }: { username: string; password: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(`Username: ${username}\nPassword: ${password}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div className="space-y-3">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-md bg-ink-soft p-4">
        <dt className="text-sm text-muted">Username</dt>
        <dd className="font-mono text-base font-semibold">{username}</dd>
        <dt className="text-sm text-muted">Password</dt>
        <dd className="font-mono text-base font-semibold">{password}</dd>
      </dl>
      <p className="text-sm text-muted">
        This password is shown only now. Give it to the person privately; they will choose their own
        password when they first log in.
      </p>
      <Button variant="secondary" size="sm" onClick={copy}>
        {copied ? <Check size={14} /> : <Copy size={14} />}
        {copied ? 'Copied' : 'Copy login details'}
      </Button>
    </div>
  )
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-end gap-3">{children}</div>
}

export function formatDate(value: string | null) {
  if (!value) return 'Never'
  return new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

/** Text that may be cut off with "...": hovering shows the full text. */
export function Truncate({ text, className }: { text: string; className?: string }) {
  return (
    <span className={cn('block truncate', className)} title={text}>
      {text}
    </span>
  )
}
