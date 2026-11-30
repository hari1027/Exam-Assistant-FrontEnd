/** Shapes returned by the backend (mirrors backend/app/schemas). */
export type Role = 'school_admin' | 'teacher' | 'parent'

export type SchoolChoice = { school_id: string; school_name: string; roles: Role[] }

export type Me = {
  id: string
  username: string
  full_name: string
  is_master_admin: boolean
  must_change_password: boolean
  school_id: string | null
  school_name: string | null
  roles: Role[]
  schools: SchoolChoice[]
}

export type TokenResponse = { access_token: string; token_type: string; me: Me }

export type TemporaryPassword = { user_id: string; username: string; temporary_password: string }

export type School = {
  id: string
  name: string
  code: string
  address: string
  city: string
  status: 'active' | 'suspended'
  created_at: string
  admin_count: number
}

export type LinkedSchool = { id: string; name: string; code: string }

export type SchoolAdmin = {
  id: string
  username: string
  full_name: string
  is_active: boolean
  must_change_password: boolean
  last_login_at: string | null
  schools: LinkedSchool[]
}

export type Overview = {
  schools_active: number
  schools_suspended: number
  school_admins: number
  teachers: number
  parents: number
  students: number
}

export type SchoolInfo = { id: string; name: string; code: string; address: string; city: string }

export type Year = {
  id: string
  name: string
  start_date: string
  end_date: string
  is_current: boolean
}

export type Section = {
  id: string
  academic_year_id: string
  standard: number
  name: string
  label: string
  student_count: number
  class_teacher_id: string | null
  class_teacher_name: string | null
}

export type Subject = { id: string; standard: number; name: string; is_active: boolean }

export type Teacher = {
  id: string
  username: string
  full_name: string
  is_active: boolean
  must_change_password: boolean
  last_login_at: string | null
  subjects_taught: number
  class_teacher_of: string | null
}

export type AssignmentItem = { section_id: string; subject_id: string; teacher_id: string | null }

export type AssignmentGrid = {
  academic_year_id: string
  sections: Section[]
  subjects: Subject[]
  teachers: Teacher[]
  assignments: AssignmentItem[]
}

export type MyWork = {
  academic_year: Year | null
  teaching: {
    section_id: string
    section_label: string
    subject_id: string
    subject_name: string
  }[]
  class_teacher_of: { section_id: string; label: string } | null
}

export type Student = {
  id: string
  section_id: string
  roll_number: string
  full_name: string
  status: 'active' | 'left'
  parent_username: string | null
  parent_has_logged_in: boolean
}

export type ImportResult = { created: number; errors: string[] }

export type AuditEntry = {
  id: string
  created_at: string
  action: string
  category: string
  summary: string
  actor_name: string
  actor_username: string | null
  ip_address: string
  changes: { field: string; before: string | null; after: string | null }[]
}

/** A page of results from a list endpoint (search and filters run on the server). */
export type Page<T> = { items: T[]; total: number; page: number; page_size: number; pages: number }

export type Option = { id: string; name: string; code?: string }
export type TeacherOption = { id: string; full_name: string; class_teacher_of: string | null }

export type AuditChange = { field: string; before: string | null; after: string | null }

// ------------------------------------------------------------------ Phase 2: library and chat
export type BookStatus = 'queued' | 'processing' | 'ready' | 'failed'

export type Chapter = {
  id: string
  number: number
  title: string
  start_page: number
  end_page: number
  chunk_count: number
}

export type Textbook = {
  id: string
  title: string
  standard: number
  subject: string
  term: number
  source_filename: string
  file_size: number
  page_count: number
  chunk_count: number
  ocr_pages: number
  status: BookStatus
  progress: number
  message: string
  created_at: string
  updated_at: string
  chapter_count: number
}

export type TextbookDetail = Textbook & { chapters: Chapter[] }

export type LibraryBook = {
  id: string
  title: string
  standard: number
  subject: string
  term: number
  chapters: Chapter[]
}

export type Citation = {
  n: number
  chapter_number: number
  chapter_title: string
  page: number
  text: string
}

export type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  citations: Citation[]
  created_at: string
}

export type Thread = {
  id: string
  title: string
  textbook_id: string
  textbook_title: string
  chapter_ids: string[]
  chapter_labels: string[]
  created_at: string
  updated_at: string
}

export type ThreadDetail = Thread & { messages: ChatMessage[] }

export type Exchange = { question: ChatMessage; answer: ChatMessage; found: boolean }

// ------------------------------------------------------------------ Phase 3: exams and papers
export type QuestionType =
  'mcq' | 'fill_blank' | 'true_false' | 'match' | 'one_word' | 'short' | 'long' | 'custom'
export type Choice = 'all' | 'any' | 'either_or'

export type PatternPart = {
  label: string
  section: string
  options: number
  example: string
  layout: 'list' | 'passage' | 'pairs'
  option_style: '(a)' | 'a.' | 'a)' | 'அ)'
  title: string
  question_type: QuestionType
  marks_each: number
  printed: number
  to_answer: number
  choice: Choice
  compulsory: number[]
  instructions: string
  /** Different marks per question, as printed ("3 + 2 = 5"); empty = marks_each for all. */
  marks_list?: number[]
  item_kinds?: string[]
  subparts?: boolean
  map_places?: number
  marks_text?: string
}

export type PatternBody = {
  /** The sample paper's own questions (read from it), so new papers don't copy them. */
  sample_questions?: string[]
  name: string
  exam_title: string
  numbering: 'continuous' | 'per_part'
  total_marks: number
  duration_minutes: number
  instructions: string
  parts: PatternPart[]
}

export type Pattern = PatternBody & {
  id: string
  source: string
  created_at: string
  marks_from_parts: number
  problems: string[]
}
export type PatternDraft = { pattern: PatternBody; marks_from_parts: number; problems: string[] }
export type PatternOption = { id: string; name: string; total_marks: number }

export type Difficulty = 'easy' | 'medium' | 'hard'
export type ExamType = 'quarterly' | 'half_yearly' | 'annual'

export type Exam = {
  id: string
  academic_year_id: string
  year_name: string
  exam_type: ExamType
  standard: number
  subject_id: string
  subject_name: string
  exam_date: string | null
  pattern_id: string | null
  pattern_name: string | null
  total_marks: number | null
  difficulty: Difficulty
  book_back_percent: number
  paper_setter_id: string | null
  paper_setter_name: string | null
  textbook_ids: string[]
  portion_chapter_ids: string[]
  /** Share of marks per book (e.g. Term 1 20 %, Term 2 80 %), adding up to 100. */
  book_shares?: { textbook_id: string; percent: number; title?: string }[]
  /** Maximum marks when the exam has no pattern (marks entered by hand). */
  max_marks?: number | null
  portion_labels: string[]
  status: string
  created_at: string
}

export type PortionBook = {
  id: string
  title: string
  term: number
  chapters: {
    id: string
    number: number
    title: string
    start_page: number
    end_page: number
    has_book_back: boolean
  }[]
}
export type SetterOption = { id: string; full_name: string; sections: string[] }

export type PaperStatus = 'draft' | 'generating' | 'submitted' | 'approved' | 'returned'

export type PaperQuestion = {
  id: string
  number: number
  display_number: number
  variant: string
  part_index: number
  slot: number
  kind: 'book_back' | 'lesson'
  question_type: QuestionType
  marks: number
  text: string
  options: string[]
  answer: string
  marking_points: { point: string; marks: number }[]
  chapter_label: string
  page: number
  difficulty: string
}

export type PaperPart = {
  label: string
  section: string
  options: number
  option_style: string
  layout: string
  passage: string
  example: string
  title: string
  question_type: QuestionType
  marks_each: number
  printed: number
  to_answer: number
  choice: Choice
  marks: number
  /** The heading's marks as printed, e.g. "3 + 2 = 5". */
  marks_text?: string
  questions: PaperQuestion[]
}

export type Paper = {
  id: string
  exam_id: string
  title: string
  exam_type: ExamType
  standard: number
  subject_name: string
  exam_date: string | null
  difficulty: Difficulty
  book_back_target: number
  book_back_actual: number
  total_marks: number
  marks_actual: number
  duration_minutes: number
  instructions: string
  exam_title: string
  numbering: string
  status: PaperStatus
  message: string
  progress: number
  review_comment: string
  setter_name: string | null
  parts: PaperPart[]
  issues: { level: 'error' | 'warning'; message: string; question_id: string | null }[]
  /** Marks per book, when the exam takes marks from several books. */
  book_split?: {
    textbook_id: string
    title: string
    percent: number
    target_marks: number
    marks: number
    actual_percent: number
  }[]
  can_edit: boolean
  can_review: boolean
  can_download: boolean
  last_change: string | null
  chat: { role: 'user' | 'assistant'; content: string; created_at: string }[]
}

export type MyExam = {
  exam_id: string
  title: string
  exam_date: string | null
  paper_id: string | null
  status: PaperStatus | 'not_started'
  ready_to_generate: boolean
  missing: string
}

export type PaperListItem = {
  id: string
  exam_id: string
  title: string
  setter_name: string | null
  status: PaperStatus
  submitted_at: string | null
}
