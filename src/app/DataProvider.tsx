import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { type ReactNode, useState } from 'react'

/**
 * Holds data loaded from the database. Keep it inside RequireSession: signing out then removes it,
 * so nothing loaded by one account is left for the next.
 */
export const DataProvider = ({ children }: { children: ReactNode }) => {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: 1 } } }),
  )
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
