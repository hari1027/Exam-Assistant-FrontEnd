import { useQueryClient } from '@tanstack/react-query'
import { Upload } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'
import { BookStatus } from '@/components/library/BookStatus'
import { SUBJECT_SUGGESTIONS, TERMS, termLabel } from '@/lib/library'
import { Actions, FilterSelect, TableBody, TableControls } from '@/components/table/TableKit'
import { useTable } from '@/components/table/useTable'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field, FormError, Input, Select } from '@/components/ui/field'
import { FilePicker } from '@/components/ui/file-picker'
import { Panel, Table, Td, Th, Toolbar, Truncate } from '@/components/ui/misc'
import { useToast } from '@/components/ui/toast'
import { STANDARDS } from '@/hooks/school'
import { api } from '@/lib/api'
import type { Textbook } from '@/lib/types'

const busy = (b: Textbook) => b.status === 'queued' || b.status === 'processing'

function UploadDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const navigate = useNavigate()
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [standard, setStandard] = useState('7')
  const [subject, setSubject] = useState('Science')
  const [term, setTerm] = useState('1')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const suggestedTitle = `${subject} - Standard ${standard}${term !== '0' ? ` - ${termLabel(Number(term))}` : ''}`

  const submit = async () => {
    if (!file) return setError('Choose the textbook PDF first.')
    setError(null)
    setSending(true)
    const form = new FormData()
    form.append('file', file)
    form.append('title', title.trim() || suggestedTitle)
    form.append('standard', standard)
    form.append('subject', subject.trim())
    form.append('term', term)
    try {
      const book = await api<Textbook>('/admin/library/textbooks', { method: 'POST', form })
      await queryClient.invalidateQueries({ queryKey: ['library'] })
      toast(`${book.title} uploaded. Reading it now; this takes a few minutes.`)
      onClose()
      navigate(`/admin/library/${book.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload the book.')
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Upload a textbook"
      wide
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!file || subject.trim().length < 2 || sending}>
            <Upload size={16} aria-hidden /> {sending ? 'Uploading...' : 'Upload and read'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <FormError message={error} />
        <FilePicker
          file={file}
          onChange={setFile}
          accept=".pdf,application/pdf"
          hint="The textbook as a PDF, up to 100 MB. Digital PDFs from the Tamil Nadu textbook portal work best."
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Standard" htmlFor="std">
            <Select id="std" value={standard} onChange={(e) => setStandard(e.target.value)}>
              {STANDARDS.map((s) => (
                <option key={s} value={s}>
                  Standard {s}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Subject" htmlFor="subj" hint="Must match the school's subject name.">
            <Input
              id="subj"
              list="subject-names"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
            <datalist id="subject-names">
              {SUBJECT_SUGGESTIONS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </Field>
          <Field label="Term" htmlFor="term">
            <Select id="term" value={term} onChange={(e) => setTerm(e.target.value)}>
              {TERMS.map(([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Title" htmlFor="title" hint={`Leave empty to use "${suggestedTitle}".`}>
          <Input
            id="title"
            value={title}
            placeholder={suggestedTitle}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
      </div>
    </Dialog>
  )
}

export function LibraryPage() {
  const [uploading, setUploading] = useState(false)
  const table = useTable<Textbook>(
    ['library'],
    '/admin/library/textbooks',
    { standard: '', status: '' },
    true,
    (data) => (data?.items.some(busy) ? 2000 : false),
  )

  return (
    <>
      <PageHeader title="Textbook library">
        Upload each State Board textbook once; every school's teachers can then use it for their
        subjects. Books are read into chapters and passages so the book assistant can answer from
        them.
      </PageHeader>
      <Toolbar>
        <Button onClick={() => setUploading(true)}>
          <Upload size={16} aria-hidden /> Upload textbook
        </Button>
      </Toolbar>
      <Panel>
        <TableControls
          search={table.search}
          onSearch={table.setSearch}
          placeholder="Search by title, subject or file name"
        >
          <FilterSelect
            label="Standard"
            value={table.filters.standard}
            onChange={(v) => table.setFilter('standard', v)}
            options={[
              ['', 'All standards'],
              ...STANDARDS.map((s): [string, string] => [String(s), `Standard ${s}`]),
            ]}
          />
          <FilterSelect
            label="Status"
            value={table.filters.status}
            onChange={(v) => table.setFilter('status', v)}
            options={[
              ['', 'All statuses'],
              ['ready', 'Ready'],
              ['processing', 'Reading'],
              ['queued', 'Waiting'],
              ['failed', 'Failed'],
            ]}
          />
        </TableControls>
        <TableBody
          query={table.query}
          onPage={table.setPage}
          isFiltered={table.isFiltered}
          emptyTitle="No textbooks yet"
          emptyText="Upload the first textbook, for example Standard 7 Science, Term I."
        >
          {(items) => (
            <Table>
              <thead>
                <tr>
                  <Th>Title</Th>
                  <Th className="w-24 text-center">Standard</Th>
                  <Th className="w-36">Subject</Th>
                  <Th className="w-28">Term</Th>
                  <Th className="w-24 text-center">Pages</Th>
                  <Th className="w-24 text-center">Chapters</Th>
                  <Th className="w-40">Status</Th>
                  <Th className="w-24 text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((b) => (
                  <tr key={b.id}>
                    <Td className="max-w-72">
                      <Link
                        to={`/admin/library/${b.id}`}
                        className="font-medium text-text hover:text-ink hover:underline"
                      >
                        <Truncate text={b.title} />
                      </Link>
                      <Truncate text={b.source_filename} className="text-xs text-muted" />
                    </Td>
                    <Td className="text-center">{b.standard}</Td>
                    <Td className="max-w-36">
                      <Truncate text={b.subject} />
                    </Td>
                    <Td>{termLabel(b.term)}</Td>
                    <Td className="text-center">{b.page_count}</Td>
                    <Td className="text-center">{b.status === 'ready' ? b.chapter_count : '-'}</Td>
                    <Td>
                      <BookStatus status={b.status} progress={b.progress} />
                    </Td>
                    <Td>
                      <Actions>
                        <Link
                          to={`/admin/library/${b.id}`}
                          className="rounded-md px-3 py-1.5 text-sm font-medium text-muted hover:bg-ink-soft hover:text-text"
                        >
                          Open
                        </Link>
                      </Actions>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </TableBody>
      </Panel>
      <UploadDialog open={uploading} onClose={() => setUploading(false)} />
    </>
  )
}
