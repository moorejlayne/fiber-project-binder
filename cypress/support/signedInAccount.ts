export const account = {
  id: '00000000-0000-0000-0000-00000000000a',
  email: 'weaver@example.com',
}

/** What Supabase answers after a successful sign-in. */
export const session = {
  access_token: 'made-up-access-token',
  refresh_token: 'made-up-refresh-token',
  token_type: 'bearer',
  expires_in: 3600,
  user: account,
}

/** For a component test of something that asks which account is signed in. */
export const keepSignedIn = () =>
  cy.then(() =>
    localStorage.setItem(
      'sb-127-auth-token',
      JSON.stringify({ ...session, expires_at: Math.floor(Date.now() / 1000) + 3600 }),
    ),
  )
