import { type DataTag, notifyManager, type QueryClient, type QueryKey } from '@tanstack/react-query'

/**
 * Changes loaded data to match what was just saved, and waits until the page shows it. An unsaved edit
 * is dropped after this, so without the wait the page would show the old values for a moment. A field
 * could then disappear while someone is typing in it.
 */
export const updateLoadedData = async <Data>(
  queryClient: QueryClient,
  queryKey: DataTag<QueryKey, Data, Error>,
  update: (data: Data) => Data,
) => {
  // A reload that started before the save would bring back the old values.
  await queryClient.cancelQueries({ queryKey, exact: true })
  const data = queryClient.getQueryData<Data>(queryKey)
  if (data === undefined) {
    // It was still loading for the first time, so that has to start again.
    void queryClient.invalidateQueries({ queryKey, exact: true })
    return
  }
  queryClient.setQueryData<Data>(queryKey, update(data))
  await new Promise<void>((resolve) => notifyManager.schedule(resolve))
}
