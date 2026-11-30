/** Marks entered by subject teachers (Phase 4). */

export type SectionProgress = {
  section_id: string
  label: string
  students: number
  entered: number
  can_edit: boolean
}

export type MarkableExam = {
  exam_id: string
  title: string
  exam_type: string
  standard: number
  subject_name: string
  exam_date: string | null
  max_marks: number | null
  sections: SectionProgress[]
}

export type MarkRow = {
  student_id: string
  roll_number: string
  full_name: string
  marks: number | null
  absent: boolean
  entered_by_name: string
  updated_at: string | null
}

export type MarkSheet = {
  exam_id: string
  title: string
  subject_name: string
  section_id: string
  section_label: string
  max_marks: number
  pass_percent: number
  can_edit: boolean
  rows: MarkRow[]
}

export type UploadResult = { saved: number; errors: string[] }

/** What the teacher has typed for one student: a mark, AB, or nothing. */
export type Draft = { text: string; absent: boolean }

export const ABSENT_WORDS = ['ab', 'a', 'absent', 'abs']

/** A typed mark: its value, or why it can't be saved. Empty = no mark. */
export function readMark(text: string, max: number): { value: number | null; error?: string } {
  const t = text.trim()
  if (!t) return { value: null }
  const value = Number(t)
  if (!Number.isFinite(value)) return { value: null, error: 'Not a number' }
  if (value < 0) return { value: null, error: "Can't be negative" }
  if (value > max) return { value: null, error: `More than ${max}` }
  if (Math.round(value * 2) !== value * 2) return { value: null, error: 'Whole or half marks' }
  return { value }
}

export const formatMark = (value: number | null) =>
  value === null ? '' : Number.isInteger(value) ? String(value) : value.toFixed(1)
