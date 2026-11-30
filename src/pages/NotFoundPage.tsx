import { Link } from 'react-router'

import { PageHeader } from '@/components/layout/PageHeader'

export function NotFoundPage() {
  return (
    <PageHeader title="Page not found">
      This address doesn't match any page.{' '}
      <Link to="/" className="font-medium text-ink underline underline-offset-4">
        Go to the home page
      </Link>
    </PageHeader>
  )
}
