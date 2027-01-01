import { type Query, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { type ReactNode, useEffect, useState } from 'react'
import { removeUnusedFilesQuietly } from '../features/projects/api/photos/unusedFiles'
import { libraryQuery } from '../features/yarn-library/api/libraryQueries'
import { projectListQuery } from '../features/projects/api/projectQueries'
import { AutosaveProvider } from '../services/autosave/AutosaveProvider'
import { createPersister } from '../services/offline/savedData'
import { OfflineCopy } from './offline/OfflineCopy'

/** The first keys of the queries to keep on the device. Links to photos would stop working, for example. */
const savedKeys: unknown[] = [projectListQuery.queryKey[0], libraryQuery.queryKey[0], 'wifs']

const isSaved = ({ queryKey, state }: Query) =>
  state.data !== undefined && savedKeys.includes(queryKey[0])

/**
 * Holds data loaded from the database and edits not saved yet. Keep it inside RequireSession: signing out then removes it,
 * so nothing loaded by one account is left for the next.
 */
export const DataProvider = ({
  accountId,
  children,
}: {
  /** Whose data to keep on this device, to view it offline. Without it, nothing is kept. */
  accountId?: string
  children: ReactNode
}) => {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 60_000, retry: 1, gcTime: Infinity } },
      }),
  )
  const [persister] = useState(() => accountId && createPersister(accountId))
  // Catches up on files that could not be removed before, such as when the connection was lost.
  useEffect(removeUnusedFilesQuietly, [])

  const content = <AutosaveProvider>{children}</AutosaveProvider>
  if (!persister) return <QueryClientProvider client={queryClient}>{content}</QueryClientProvider>
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: Infinity,
        // Another version of the app may expect other data.
        buster: import.meta.env.VITE_APP_VERSION,
        dehydrateOptions: { shouldDehydrateQuery: isSaved, shouldDehydrateMutation: () => false },
      }}
    >
      <OfflineCopy />
      {content}
    </PersistQueryClientProvider>
  )
}
