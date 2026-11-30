import { LoaderCircle, X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { useSaving } from '@/hooks/useSaving'

/** A modal built on the native <dialog>: focus trap, Escape and backdrop for free. */
export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
  wide,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  // A modal dialog sits above the page's own "Saving..." cover (the browser's
  // top layer), so it shows its own cover and can't close until saves finish.
  const saving = useSaving()
  const requestClose = () => {
    if (!saving) onClose()
  }

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault() // Escape: close only when nothing is saving
        requestClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose() // click on the backdrop
      }}
      className={`m-auto w-[calc(100%-2rem)] rounded-lg border border-line bg-surface p-0 text-text shadow-2xl backdrop:bg-black/40 ${wide ? 'max-w-5xl' : 'max-w-md'}`}
    >
      {open && (
        <div className="relative flex max-h-[85vh] flex-col" aria-busy={saving}>
          {saving && (
            <div
              className="absolute inset-0 z-10 grid place-items-center rounded-lg"
              aria-live="polite"
            >
              <div className="appear-late absolute inset-0 rounded-lg bg-surface/70" />
              <span className="appear-late relative flex items-center gap-2 rounded-md border border-line bg-surface px-4 py-2 text-sm shadow">
                <LoaderCircle size={16} className="animate-spin text-ink" aria-hidden />
                Saving...
              </span>
            </div>
          )}
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <h2 className="font-semibold">{title}</h2>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close"
              onClick={requestClose}
              disabled={saving}
            >
              <X size={18} />
            </Button>
          </div>
          <div className="overflow-y-auto px-5 py-4">{children}</div>
          {footer && (
            <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>
          )}
        </div>
      )}
    </dialog>
  )
}

/** A yes/no question before something that can't be undone. */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  danger,
  busy,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  message: ReactNode
  confirmLabel: string
  danger?: boolean
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} disabled={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-sm text-muted">{message}</div>
    </Dialog>
  )
}
