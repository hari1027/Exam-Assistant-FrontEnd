import { Field, Select } from '@/components/ui/field'
import type { Year } from '@/lib/types'

export function YearSelect({
  years,
  value,
  onChange,
}: {
  years: Year[]
  value: string | undefined
  onChange: (id: string) => void
}) {
  if (years.length < 2) return null
  return (
    <Field label="Academic year" htmlFor="year" className="w-44">
      <Select id="year" value={value} onChange={(e) => onChange(e.target.value)}>
        {years.map((y) => (
          <option key={y.id} value={y.id}>
            {y.name}
            {y.is_current ? ' (current)' : ''}
          </option>
        ))}
      </Select>
    </Field>
  )
}
