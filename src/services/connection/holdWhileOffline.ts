/** The request that replaces a sign-in's token, which works for an hour, with a new one. */
const isTokenRefresh = (address: string) =>
  address.includes('/auth/v1/token') && address.includes('grant_type=refresh_token')

const waitForConnection = () =>
  new Promise<void>((resolve) => {
    if (navigator.onLine) resolve()
    else window.addEventListener('online', () => resolve(), { once: true })
  })

/**
 * A fetch for Supabase that holds token refreshes until there is a connection. If one failed instead,
 * Supabase would report being signed out, and would not try again for a minute after the connection returns.
 */
export const holdWhileOffline: typeof fetch = async (request, options) => {
  if (isTokenRefresh(request instanceof Request ? request.url : String(request)))
    await waitForConnection()
  return fetch(request, options)
}
