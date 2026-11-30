/** Shared labels for textbooks. */
export const TERMS: [string, string][] = [
  ['0', 'Whole year'],
  ['1', 'Term I'],
  ['2', 'Term II'],
  ['3', 'Term III'],
]
export const termLabel = (term: number) =>
  TERMS.find(([v]) => Number(v) === term)?.[1] ?? 'Whole year'
export const SUBJECT_SUGGESTIONS = [
  'Tamil',
  'English',
  'Mathematics',
  'Science',
  'Social Science',
  'Environmental Science',
]
