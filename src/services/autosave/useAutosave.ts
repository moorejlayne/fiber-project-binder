import { createContext, useCallback, useContext, useSyncExternalStore } from 'react'
import { type AutosaveStore, createAutosaveStore } from './autosaveStore'

export const AutosaveContext = createContext<AutosaveStore>(createAutosaveStore())

export const useAutosaveStore = () => useContext(AutosaveContext)

export const useSaveStatus = () => {
  const store = useAutosaveStore()
  return useSyncExternalStore(store.subscribe, store.getStatus)
}

/**
 * Saves one record as it is edited. Show `changes` over what was loaded, and call `change` with the
 * fields that were edited. `save` can run after the page has closed.
 */
export const useAutosave = <Fields extends object>(
  key: string,
  save: (changes: Partial<Fields>) => Promise<unknown>,
) => {
  const store = useAutosaveStore()
  const changes = useSyncExternalStore(
    store.subscribe,
    useCallback(() => store.getChanges(key), [store, key]),
  ) as Partial<Fields>
  return {
    changes,
    change: (edited: Partial<Fields>) =>
      store.change(key, edited, (unsaved) => save(unsaved as Partial<Fields>)),
  }
}
