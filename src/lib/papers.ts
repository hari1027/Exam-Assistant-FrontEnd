import type {
  Choice,
  Difficulty,
  ExamType,
  PaperStatus,
  PatternPart,
  QuestionType,
} from '@/lib/types'

export const QUESTION_TYPES: [QuestionType, string][] = [
  ['mcq', 'Choose the correct answer'],
  ['fill_blank', 'Fill in the blanks'],
  ['true_false', 'True or false'],
  ['match', 'Match the following'],
  ['one_word', 'One word / one sentence'],
  ['short', 'Short answer'],
  ['long', 'Long answer'],
  ['custom', 'Other'],
]
export const CHOICES: [Choice, string][] = [
  ['all', 'Answer all'],
  ['any', 'Answer any (a choice)'],
  ['either_or', 'Either / or pairs'],
]
export const EXAM_TYPES: [ExamType, string][] = [
  ['quarterly', 'Quarterly'],
  ['half_yearly', 'Half-yearly'],
  ['annual', 'Annual'],
]
export const examTypeLabel = (t: string) => EXAM_TYPES.find(([v]) => v === t)?.[1] ?? t

export const DIFFICULTIES: { value: Difficulty; label: string; bookBack: number; text: string }[] =
  [
    {
      value: 'easy',
      label: 'Easy',
      bookBack: 90,
      text: '90% of marks from book back questions, 10% from inside the lesson.',
    },
    {
      value: 'medium',
      label: 'Medium',
      bookBack: 80,
      text: '80% book back, 20% from inside the lesson.',
    },
    {
      value: 'hard',
      label: 'Hard',
      bookBack: 70,
      text: '70% book back, 30% from inside the lesson.',
    },
  ]

export const PAPER_STATUS: Record<
  PaperStatus | 'not_started',
  { label: string; tone: 'ok' | 'mark' | 'ink' | 'muted' }
> = {
  not_started: { label: 'Not started', tone: 'muted' },
  generating: { label: 'Being written', tone: 'ink' },
  draft: { label: 'Draft', tone: 'muted' },
  submitted: { label: 'Waiting for approval', tone: 'ink' },
  returned: { label: 'Returned for changes', tone: 'mark' },
  approved: { label: 'Approved', tone: 'ok' },
}

export const partMarks = (p: Pick<PatternPart, 'marks_each' | 'to_answer' | 'marks_list'>) =>
  p.marks_list && p.marks_list.length > 0
    ? p.marks_list.reduce((sum, m) => sum + m, 0)
    : p.marks_each * p.to_answer

/** "3, 2" -> [3, 2]; anything else -> [] (all questions carry "Marks each"). */
export const parseMarksList = (text: string): number[] => {
  const values = text
    .split(/[,+\s]+/)
    .filter(Boolean)
    .map((v) => Number(v))
  return values.length > 1 && values.every((v) => Number.isInteger(v) && v >= 1 && v <= 50)
    ? values
    : []
}

/** The same checks the server makes, shown while the pattern is edited. */
export function patternProblems(parts: PatternPart[], total: number): string[] {
  const out: string[] = []
  if (!parts.length) out.push('Add at least one part.')
  parts.forEach((p, i) => {
    const name = `Part ${i + 1} (${p.title || 'untitled'})`
    if (!p.title.trim()) out.push(`${name} needs a title.`)
    if (p.choice === 'any' && !(p.to_answer >= 1 && p.to_answer < p.printed))
      out.push(`${name}: with a choice, fewer questions are answered than printed.`)
  })
  const seen: string[] = []
  parts.forEach((p, i) => {
    const section = p.section.trim()
    if (section && seen.length && seen[seen.length - 1] !== section && seen.includes(section))
      out.push(
        `${p.label || `Part ${i + 1}`} is in ${section}, but comes after other sections: move it up next to the other ${section} parts.`,
      )
    if (section && seen[seen.length - 1] !== section) seen.push(section)
  })
  const sum = parts.reduce((n, p) => n + partMarks(p), 0)
  if (parts.length && sum !== total)
    out.push(`The parts add up to ${sum} marks, but the paper is for ${total} marks.`)
  return out
}
