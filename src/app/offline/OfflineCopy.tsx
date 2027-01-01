import { onlineManager, useIsRestoring, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { saveForOffline } from './saveForOffline'

/** Returning to the app sooner than this does not load everything again. */
const timeBetweenCopies = 15 * 60 * 1000

/** Keeps everything on this device up to date for viewing offline, in the background. */
export const OfflineCopy = () => {
  const queryClient = useQueryClient()
  const isRestoring = useIsRestoring()

  useEffect(() => {
    if (isRestoring) return
    let lastStart = -Infinity
    const save = () => {
      if (!onlineManager.isOnline()) return
      lastStart = Date.now()
      // What fails is tried again the next time. Until then, the older copy stays.
      saveForOffline(queryClient, lastStart).catch(() => undefined)
    }
    const saveIfOld = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastStart > timeBetweenCopies)
        save()
    }
    save()
    const stopListening = onlineManager.subscribe(save)
    document.addEventListener('visibilitychange', saveIfOld)
    return () => {
      stopListening()
      document.removeEventListener('visibilitychange', saveIfOld)
    }
  }, [queryClient, isRestoring])

  // An installed app can ask the browser to never clear this on its own. Not in a tab, where Firefox
  // would ask the person.
  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches) void navigator.storage?.persist()
  }, [])

  return null
}
