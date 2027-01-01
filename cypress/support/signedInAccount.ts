import type { Session } from '@supabase/supabase-js'

export const account = {
  id: '00000000-0000-0000-0000-00000000000a',
  email: 'weaver@example.com',
  app_metadata: {},
}

/** What Supabase answers after a successful sign-in. */
export const session = {
  access_token: 'made-up-access-token',
  refresh_token: 'made-up-refresh-token',
  token_type: 'bearer',
  expires_in: 3600,
  user: account,
}

/** The session of the shared demo login, which only its app_metadata tells apart. */
export const demoSession = {
  ...session,
  user: { ...account, app_metadata: { is_demo: true } },
} as unknown as Session

/** For a component test of something that asks which account is signed in. */
export const keepSignedIn = () =>
  cy.then(() =>
    localStorage.setItem(
      'sb-127-auth-token',
      JSON.stringify({ ...session, expires_at: Math.floor(Date.now() / 1000) + 3600 }),
    ),
  )
