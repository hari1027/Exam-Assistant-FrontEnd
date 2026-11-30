import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { z } from 'zod'

import { Button } from '@/components/ui/button'
import { Field, FormError, Input } from '@/components/ui/field'
import { homePath, useAuth } from '@/lib/auth'

const schema = z.object({
  username: z.string().trim().min(1, 'Enter your username.'),
  password: z.string().min(1, 'Enter your password.'),
})
type Values = z.infer<typeof schema>

export function LoginPage() {
  const { status, me, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema) })

  if (status === 'signed-in' && me) return <Navigate to={homePath(me)} replace />

  const onSubmit = async (values: Values) => {
    setError(null)
    try {
      const signedIn = await login(values.username, values.password)
      const from = (location.state as { from?: string } | null)?.from
      navigate(signedIn.must_change_password ? '/change-password' : (from ?? homePath(signedIn)), {
        replace: true,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not log in.')
    }
  }

  return (
    <div className="grid min-h-full md:grid-cols-[1.1fr_1fr]">
      <div className="hidden flex-col justify-between bg-ink p-12 text-white md:flex dark:bg-ink-soft">
        <div className="flex items-center gap-3">
          <img src="/favicon.svg" alt="" className="h-10 w-10 rounded-lg ring-2 ring-white/30" />
          <span className="text-lg font-semibold">Exam Assistant</span>
        </div>
        <div className="max-w-md">
          <p className="text-4xl leading-tight font-semibold">
            Question papers, fair marking and results, for every class in your school.
          </p>
          <p className="mt-4 text-white/75 dark:text-muted">
            For Tamil Nadu State Board schools, Standards 6 to 12.
          </p>
        </div>
        <p className="text-sm text-white/60 dark:text-muted">
          Parents: use the username and password on the slip from your child's class teacher.
        </p>
      </div>

      <div className="flex items-center justify-center p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-sm space-y-5" noValidate>
          <div>
            <h1 className="text-2xl font-semibold">Log in</h1>
            <p className="mt-1 text-sm text-muted">Use the username your school gave you.</p>
          </div>
          <FormError message={error} />
          <Field label="Username" htmlFor="username" error={formState.errors.username?.message}>
            <Input
              id="username"
              autoComplete="username"
              autoCapitalize="none"
              autoFocus
              aria-invalid={!!formState.errors.username}
              {...register('username')}
            />
          </Field>
          <Field label="Password" htmlFor="password" error={formState.errors.password?.message}>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              aria-invalid={!!formState.errors.password}
              {...register('password')}
            />
          </Field>
          <Button type="submit" className="w-full" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? 'Logging in...' : 'Log in'}
          </Button>
          <p className="text-center text-xs text-muted">
            Forgot your password? Ask your school office to reset it.
          </p>
        </form>
      </div>
    </div>
  )
}
