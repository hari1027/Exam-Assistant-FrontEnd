/** Analytics and dashboards (Phase 5). */

export type Stats = {
  students: number
  entered: number
  appeared: number
  absent: number
  passed: number
  failed: number
  pass_percent: number | null
  average_percent: number | null
  highest: number | null
  lowest: number | null
  bands: { band: string; count: number }[]
}

export type StudentLine = {
  student_id: string
  roll_number: string
  full_name: string
  class: string
  total: number
  total_max: number
  percent: number | null
  result: 'Pass' | 'Fail' | 'Incomplete'
  rank: number | null
  failed_subjects: string[]
  reason?: string
}

export type Options = {
  year_id: string
  year: string
  exam_types: { value: string; label: string }[]
  standards: number[]
  pass_percent: number
}

export type SchoolDashboard = {
  year: string
  exam: string
  cards: {
    entered_percent: number | null
    pass_percent: number | null
    average_percent: number | null
    absent: number
    students: number
  }
  bands: { band: string; count: number }[]
  by_class: ({ class: string } & Stats)[]
  by_subject: ({ subject: string; standard: number } & Stats)[]
  pending: { class: string; subject: string; teacher: string; entered: number; students: number }[]
  top: StudentLine[]
  support: StudentLine[]
}

export type TeacherDashboard = {
  exam: string
  classes: ({
    class: string
    section_id: string
    subject: string
    subject_id: string
    standard: number
    max_marks: number
    failed_students: {
      roll_number: string
      full_name: string
      marks: number | null
      absent: boolean
    }[]
  } & Stats)[]
}

export type ClassResults = {
  class: string
  exam: string
  exam_types: { value: string; label: string }[]
  pass_percent: number
  subjects: ({ subject_id: string; subject: string; max_marks: number } & Stats)[]
  rows: (StudentLine & {
    subjects: {
      subject_id: string
      marks: number | null
      absent: boolean
      percent: number | null
      passed: boolean | null
    }[]
  })[]
  summary: Stats
  support: StudentLine[]
}

export type Trend = {
  points: {
    exam_type: string
    exam: string
    pass_percent: number | null
    average_percent: number | null
  }[]
}

export type ChildResults = {
  student: { full_name: string; roll_number: string; class: string }
  pass_percent: number
  exams: {
    exam_type: string
    exam: string
    subjects: {
      subject: string
      marks: number | null
      max_marks: number
      absent: boolean
      entered: boolean
      percent: number | null
      passed: boolean | null
      class_average: number | null
    }[]
    total: number
    total_max: number
    percent: number | null
    result: string
    rank: number | null
    class_size: number
  }[]
}

export const pct = (v: number | null | undefined) =>
  v === null || v === undefined ? '-' : `${v} %`
export const num = (v: number | null | undefined) =>
  v === null || v === undefined ? '-' : Number.isInteger(v) ? String(v) : v.toFixed(1)
