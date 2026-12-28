import { isAuthApiError } from '@supabase/supabase-js'
import { useState } from 'react'
import buttonStyles from '../../components/button/Button.module.css'
import styles from './SignInForm.module.css'
import type { AuthenticationClient } from './useSession'

const describe = (error: Error) => {
  if (!isAuthApiError(error))
    return 'Could not reach the server. Check your connection and try again.'
  if (error.code === 'invalid_credentials') return 'That email and password do not match.'
  if (error.status === 429) return 'Too many attempts. Wait a few minutes and try again.'
  return 'Could not sign in. Try again in a moment.'
}

export const SignInForm = ({ client }: { client: AuthenticationClient }) => {
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const signIn = async (form: FormData) => {
    setIsSubmitting(true)
    setMessage('')
    const { error } = await client.auth.signInWithPassword({
      email: String(form.get('email')).trim(),
      password: String(form.get('password')),
    })
    setIsSubmitting(false)
    if (error) setMessage(describe(error))
  }

  return (
    <main className={styles.page}>
      <title>Sign in · Fiber Project Binder</title>
      <h1>Fiber Project Binder</h1>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          void signIn(new FormData(event.currentTarget))
        }}
      >
        <label className={styles.field}>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label className={styles.field}>
          Password
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <button
          type="submit"
          disabled={isSubmitting}
          className={`${buttonStyles.button} ${buttonStyles.primary}`}
        >
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>
        {message && (
          <p role="alert" className={styles.error}>
            {message}
          </p>
        )}
      </form>
    </main>
  )
}
