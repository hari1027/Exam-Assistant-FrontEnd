import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { z } from 'zod'

import { Button } from '@/components/ui/button'
import { Field, FormError, Input } from '@/components/ui/field'
import { useToast } from '@/components/ui/toast'
import { homePath, useAuth } from '@/lib/auth'

const schema = z
  .object({
    current: z.string().min(1, 'Enter your current password.'),
    next: z
      .string()
      .min(8, 'Use at least 8 characters.')
      .regex(/[A-Za-z]/, 'Use both letters and numbers.')
      .regex(/\d/, 'Use both letters and numbers.'),
    repeat: z.string(),
  })
  .refine((v) => v.next === v.repeat, { message: 'The passwords do not match.', path: ['repeat'] })
  .refine((v) => v.next !== v.current, {
    message: 'Choose a password different from the current one.',
    path: ['next'],
  })
type Values = z.infer<typeof schema>

export function ChangePasswordPage() {
  const { me, changePassword, logout } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema) })
  const forced = !!me?.must_change_password

  const onSubmit = async (values: Values) => {
    setError(null)
    try {
      const updated = await changePassword(values.current, values.next)
      toast('Password changed. Other devices have been signed out.')
      navigate(homePath(updated), { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change the password.')
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center p-6">
      <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-sm space-y-5" noValidate>
        <div className="notebook-header rounded-r-md bg-surface pt-4 pr-4 pb-6 pl-5">
          <h1 className="text-2xl font-semibold">
            {forced ? 'Choose your own password' : 'Change password'}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {forced
              ? `Welcome, ${me?.full_name}. Replace the temporary password with one only you know.`
              : 'You will stay signed in here; other devices will be signed out.'}
          </p>
        </div>
        <FormError message={error} />
        <Field
          label={forced ? 'Temporary password' : 'Current password'}
          htmlFor="current"
          error={formState.errors.current?.message}
        >
          <Input
            id="current"
            type="password"
            autoComplete="current-password"
            {...register('current')}
          />
        </Field>
        <Field
          label="New password"
          htmlFor="next"
          hint="At least 8 characters, with letters and numbers."
          error={formState.errors.next?.message}
        >
          <Input id="next" type="password" autoComplete="new-password" {...register('next')} />
        </Field>
        <Field
          label="Repeat new password"
          htmlFor="repeat"
          error={formState.errors.repeat?.message}
        >
          <Input id="repeat" type="password" autoComplete="new-password" {...register('repeat')} />
        </Field>
        <div className="flex gap-2">
          <Button type="submit" className="flex-1" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? 'Saving...' : 'Save password'}
          </Button>
          {forced ? (
            <Button type="button" variant="secondary" onClick={() => logout()}>
              Log out
            </Button>
          ) : (
            <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
              Cancel
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}
