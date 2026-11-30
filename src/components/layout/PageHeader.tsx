import type { ReactNode } from 'react'

/** Every page opens with a notebook-style header: ruled lines and a red margin. */
export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="notebook-header mb-8 rounded-r-md bg-surface pt-5 pr-5 pb-7 pl-6">
      <h1 className="text-2xl font-semibold tracking-tight text-text md:text-3xl">{title}</h1>
      {children && <div className="mt-2 max-w-2xl text-muted">{children}</div>}
    </div>
  )
}
