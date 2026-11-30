import type { ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { Badge, Panel } from '@/components/ui/misc'

const BLUE = '#3b82f6'
const GREEN = '#16a34a'
const AMBER = '#d97706'
const BAND_COLOURS = ['#16a34a', '#65a30d', '#3b82f6', '#d97706', '#dc2626']

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string
  value: ReactNode
  hint?: string
}) {
  return (
    <Panel className="p-4">
      <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </Panel>
  )
}

export function ResultBadge({ result }: { result: string | null | undefined }) {
  if (result === 'Pass') return <Badge tone="ok">Pass</Badge>
  if (result === 'Fail') return <Badge tone="mark">Fail</Badge>
  if (result === 'Absent') return <Badge>Absent</Badge>
  return <Badge>{result ?? '-'}</Badge>
}

export function ChartPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Panel className="p-4">
      <p className="mb-2 text-sm font-medium">{title}</p>
      <div className="h-64">{children}</div>
    </Panel>
  )
}

/** How many marks fall in each grade band (90-100, 75-89, ...). */
export function BandsChart({ bands }: { bands: { band: string; count: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={bands}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
        <XAxis dataKey="band" fontSize={12} />
        <YAxis allowDecimals={false} fontSize={12} />
        <Tooltip />
        <Bar dataKey="count" name="Marks">
          {bands.map((b, i) => (
            <Cell key={b.band} fill={BAND_COLOURS[i % BAND_COLOURS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Pass % and average % side by side, for classes or subjects. */
export function CompareChart({
  data,
}: {
  data: { name: string; pass_percent: number | null; average_percent: number | null }[]
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
        <XAxis dataKey="name" fontSize={12} />
        <YAxis domain={[0, 100]} fontSize={12} unit="%" />
        <Tooltip formatter={(v) => `${v} %`} />
        <Legend />
        <Bar dataKey="pass_percent" name="Pass %" fill={GREEN} />
        <Bar dataKey="average_percent" name="Average %" fill={BLUE} />
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Pass % and average % across the year's exams. */
export function TrendChart({
  points,
}: {
  points: { exam: string; pass_percent: number | null; average_percent: number | null }[]
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={points}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
        <XAxis dataKey="exam" fontSize={12} />
        <YAxis domain={[0, 100]} fontSize={12} unit="%" />
        <Tooltip formatter={(v) => `${v} %`} />
        <Legend />
        <Line dataKey="pass_percent" name="Pass %" stroke={GREEN} strokeWidth={2} />
        <Line dataKey="average_percent" name="Average %" stroke={AMBER} strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  )
}
