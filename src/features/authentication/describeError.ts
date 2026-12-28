import { type AuthError, isAuthRetryableFetchError } from '@supabase/supabase-js'

const knownMessages: Record<string, string> = {
  invalid_credentials: 'That email and password do not match.',
  same_password: 'That is already your password. Choose a different one.',
  weak_password: 'That password is too short or too easy to guess. Choose a stronger one.',
}

/** Turns a Supabase login error into something to show. `fallback` covers unexpected failures. */
export const describeError = (error: AuthError, fallback: string) => {
  if (isAuthRetryableFetchError(error))
    return 'Could not reach the server. Check your connection and try again.'
  if (error.status === 429) return 'Too many attempts. Wait a few minutes and try again.'
  return knownMessages[error.code ?? ''] ?? `${fallback} Try again in a moment.`
}
