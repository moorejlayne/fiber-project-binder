import { useSyncExternalStore } from 'react'
import { registerSW as registerServiceWorker } from 'virtual:pwa-register'

let isReady = false
let listener: () => void = () => undefined

export const reportNewVersion = () => {
  isReady = true
  listener()
}

/** An installed app can stay open for weeks, so it also looks for a new version on returning to it. */
export const checkOnReturn = (
  _address: string,
  registration?: Pick<ServiceWorkerRegistration, 'update'>,
) => {
  const check = () => {
    // Without a connection this fails, and the next time will do.
    if (document.visibilityState === 'visible') registration?.update().catch(() => undefined)
  }
  document.addEventListener('visibilitychange', check)
  // On a computer, a window beside another one stays visible while something else is used.
  window.addEventListener('focus', check)
}

/** Starts the service worker, which keeps the app itself on the device. Only the published app has one. */
const switchVersion = registerServiceWorker({
  onNeedRefresh: reportNewVersion,
  onRegisteredSW: checkOnReturn,
})

const subscribe = (onChange: () => void) => {
  listener = onChange
  return () => {
    listener = () => undefined
  }
}

/** A way to switch to a new version of the app, once it is on the device. It loads the page again. */
export const useNewVersion = () =>
  useSyncExternalStore(subscribe, () => isReady) ? () => void switchVersion() : undefined
