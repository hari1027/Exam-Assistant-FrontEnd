import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'

import { api } from '@/lib/api'
import type { Section, Subject, TeacherOption, Year } from '@/lib/types'

/** Every academic year, for year pickers. */
export const useYears = () =>
  useQuery({ queryKey: ['years', 'options'], queryFn: () => api<Year[]>('/school/years/options') })

/** The year chosen in the address (?year=...), or the current year. */
export function useSelectedYear() {
  const years = useYears()
  const [params, setParams] = useSearchParams()
  const chosen = params.get('year')
  const year =
    years.data?.find((y) => y.id === chosen) ??
    years.data?.find((y) => y.is_current) ??
    years.data?.[0]
  const setYear = (id: string) =>
    setParams((p) => {
      p.set('year', id)
      return p
    })
  return { years, year, setYear }
}

export const useSections = (yearId: string | undefined) =>
  useQuery({
    queryKey: ['sections', yearId],
    queryFn: () => api<Section[]>(`/school/sections?academic_year_id=${yearId}`),
    enabled: !!yearId,
  })

export const useSubjects = () =>
  useQuery({ queryKey: ['subjects'], queryFn: () => api<Subject[]>('/school/subjects') })

/** Active teachers, for pickers. */
export const useTeacherOptions = () =>
  useQuery({
    queryKey: ['teachers', 'options'],
    queryFn: () => api<TeacherOption[]>('/school/teachers/options'),
  })

export const STANDARDS = [6, 7, 8, 9, 10, 11, 12]
