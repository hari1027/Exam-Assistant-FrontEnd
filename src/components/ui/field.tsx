import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'

import { cn } from '@/lib/utils'

const control =
  'h-10 w-full rounded-md border border-field bg-surface px-3 text-sm text-text placeholder:text-muted ' +
  'shadow-[inset_0_1px_2px_rgb(16_24_40/0.06)] transition-colors hover:border-muted ' +
  'focus:border-ink focus:ring-2 focus:ring-ink/20 focus:outline-none ' +
  'disabled:opacity-60 aria-[invalid=true]:border-mark'

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(control, className)} {...props} />
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(control, 'pr-8', className)} {...props} />
}

/** A labelled form field with an optional hint and error message. */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string
  htmlFor?: string
  hint?: string
  error?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium text-text">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-sm text-mark" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted">{hint}</p>
      )}
    </div>
  )
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null
  return (
    <p className="rounded-md bg-mark-soft px-3 py-2 text-sm text-mark" role="alert">
      {message}
    </p>
  )
}
