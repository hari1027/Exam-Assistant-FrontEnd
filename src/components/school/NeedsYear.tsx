import { Link } from 'react-router'

import { EmptyState, Panel } from '@/components/ui/misc'

/** Shown where a screen needs an academic year that doesn't exist yet. */
export function NeedsYear() {
  return (
    <Panel>
      <EmptyState title="Create an academic year first">
        Classes, teachers' subjects and students all belong to a year.{' '}
        <Link to="/school/years" className="font-medium text-ink underline underline-offset-4">
          Add the academic year
        </Link>
      </EmptyState>
    </Panel>
  )
}
