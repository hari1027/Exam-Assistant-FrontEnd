import { FileText, Upload, X } from 'lucide-react'
import { useId, useRef, useState, type DragEvent } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} bytes`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/**
 * A drop zone for one file: drag a file onto it, or click to browse.
 * Shows the chosen file's name and size, with a way to pick another.
 */
export function FilePicker({
  file,
  onChange,
  accept,
  hint,
}: {
  file: File | null
  onChange: (file: File | null) => void
  accept: string // e.g. ".csv,text/csv"
  hint: string // e.g. "CSV file, up to 200 students"
}) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const extensions = accept.split(',').filter((a) => a.startsWith('.'))
  const accepts = (f: File) =>
    extensions.length === 0 || extensions.some((ext) => f.name.toLowerCase().endsWith(ext))

  const choose = (f: File | null | undefined) => {
    if (!f) return
    if (!accepts(f)) {
      setError(`That file isn't a ${extensions.join(' or ')} file.`)
      return
    }
    setError(null)
    onChange(f)
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    choose(e.dataTransfer.files[0])
  }

  return (
    <div>
      <input
        ref={input}
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          choose(e.target.files?.[0])
          e.target.value = '' // lets the same file be chosen again later
        }}
      />
      {file ? (
        <div className="flex items-center gap-3 rounded-md border border-field bg-surface p-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-ink-soft text-ink">
            <FileText size={20} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-text" title={file.name}>
              {file.name}
            </span>
            <span className="block text-xs text-muted">{formatSize(file.size)}</span>
          </span>
          <Button variant="secondary" size="sm" onClick={() => input.current?.click()}>
            Choose a different file
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Remove file"
            onClick={() => onChange(null)}
          >
            <X size={16} />
          </Button>
        </div>
      ) : (
        <label
          htmlFor={id}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'flex cursor-pointer flex-col items-center gap-2 rounded-md border-2 border-dashed px-4 py-7 text-center transition-colors',
            dragging ? 'border-ink bg-ink-soft' : 'border-field hover:border-ink hover:bg-ink-soft',
          )}
        >
          <span className="grid h-10 w-10 place-items-center rounded-full bg-ink-soft text-ink">
            <Upload size={20} aria-hidden />
          </span>
          <span className="text-sm font-medium text-text">
            {dragging ? 'Drop the file here' : 'Drag a file here, or click to choose one'}
          </span>
          <span className="text-xs text-muted">{hint}</span>
        </label>
      )}
      {error && (
        <p className="mt-2 text-sm text-mark" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
