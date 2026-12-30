import { type ReactNode, useEffect, useState } from 'react'
import { createAutosaveStore } from './autosaveStore'
import { AutosaveContext } from './useAutosave'

/** Saves edits on leaving a field, when the app is hidden, and when the connection returns. */
export const AutosaveProvider = ({ children }: { children: ReactNode }) => {
  const [store] = useState(createAutosaveStore)

  useEffect(() => {
    const listening = new AbortController()
    const { signal } = listening
    window.addEventListener('focusout', store.saveNow, { signal })
    document.addEventListener('visibilitychange', store.saveNow, { signal })
    window.addEventListener('online', store.retry, { signal })
    // Asks before closing the tab while something is unsaved.
    window.addEventListener(
      'beforeunload',
      (event) => {
        store.saveNow()
        if (['saving', 'failed'].includes(store.getStatus())) event.preventDefault()
      },
      { signal },
    )
    return () => {
      listening.abort()
      // Signing out removes this. Nothing may be saved after that.
      store.forget('')
    }
  }, [store])

  return <AutosaveContext value={store}>{children}</AutosaveContext>
}
