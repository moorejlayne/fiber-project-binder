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
