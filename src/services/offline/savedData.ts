import type { PersistedClient, Persister } from '@tanstack/react-query-persist-client'

const databaseName = 'offline'
const storeName = 'loadedData'
/** Changes often come several at a time, such as while a page loads. */
const writeDelay = 1000

const waitFor = <Result>(request: IDBRequest<Result>) =>
  new Promise<Result>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

const openStore = async (mode: IDBTransactionMode) => {
  const request = indexedDB.open(databaseName)
  request.onupgradeneeded = () => request.result.createObjectStore(storeName)
  const database = await waitFor(request)
  const transaction = database.transaction(storeName, mode)
  // Closed once the work is done, so that no connection is left open.
  transaction.oncomplete = () => database.close()
  return transaction.objectStore(storeName)
}

let waitingClient: PersistedClient | undefined
let waitingWrite: number | undefined

/**
 * Keeps what one account has loaded in the browser's database, which has room for more than localStorage.
 * Without that database, such as in some private windows, the app works as usual but not offline.
 */
export const createPersister = (accountId: string): Persister => ({
  persistClient: (client) => {
    waitingClient = client
    waitingWrite ??= window.setTimeout(() => {
      waitingWrite = undefined
      // As text, which leaves out what the browser's database refuses, such as functions in an error.
      const text = JSON.stringify(waitingClient)
      openStore('readwrite')
        .then((store) => waitFor(store.put(text, accountId)))
        .catch(() => undefined)
    }, writeDelay)
  },
  restoreClient: async () => {
    try {
      const store = await openStore('readonly')
      const text = await waitFor<string | undefined>(store.get(accountId))
      return text ? (JSON.parse(text) as PersistedClient) : undefined
    } catch {
      return undefined
    }
  },
  removeClient: removeSavedData,
})

/** Removes the data of every account. */
export const removeSavedData = async () => {
  window.clearTimeout(waitingWrite)
  waitingWrite = undefined
  const store = await openStore('readwrite')
  await waitFor(store.clear())
}
