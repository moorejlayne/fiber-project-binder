import { useSyncExternalStore } from 'react'
import { registerSW as registerServiceWorker } from 'virtual:pwa-register'

let isReady = false
let listener: () => void = () => undefined

export const reportNewVersion = () => {
  isReady = true
  listener()
}

/** An installed app can stay open for weeks, so it also looks for a new version on returning to it. */
export const checkOnReturn = (registration?: Pick<ServiceWorkerRegistration, 'update'>) => {
  const check = () => {
    // Without a connection this fails, and the next time will do.
    if (document.visibilityState === 'visible') registration?.update().catch(() => undefined)
  }
  document.addEventListener('visibilitychange', check)
  // On a computer, a window beside another one stays visible while something else is used.
  window.addEventListener('focus', check)
}

/** How long to wait for the new version to take over, in milliseconds, before loading the page anyway. */
const longestWait = 3000

/**
 * Makes the new version take over, then loads the page again. The plugin's own way only does so for a page
 * that the service worker already controlled when it opened. The first page after adding the app is not
 * controlled, and there the new version also takes over by itself, so nothing may be waiting.
 */
export const loadNewVersion = (
  registration: Pick<ServiceWorkerRegistration, 'waiting'>,
  reload = () => window.location.reload(),
) => {
  const newWorker = registration.waiting
  if (!newWorker) return reload()
  const reloadOnce = () => {
    window.clearTimeout(waiting)
    newWorker.removeEventListener('statechange', reloadWhenActive)
    reload()
  }
  const reloadWhenActive = () => {
    if (newWorker.state === 'activated') reloadOnce()
  }
  const waiting = window.setTimeout(reloadOnce, longestWait)
  newWorker.addEventListener('statechange', reloadWhenActive)
  newWorker.postMessage({ type: 'SKIP_WAITING' })
}

let currentRegistration: ServiceWorkerRegistration | undefined

/** Starts the service worker, which keeps the app itself on the device. Only the published app has one. */
registerServiceWorker({
  onNeedRefresh: reportNewVersion,
  onRegisteredSW: (_address, registration) => {
    currentRegistration = registration
    checkOnReturn(registration)
  },
})

const switchVersion = () => {
  if (currentRegistration) loadNewVersion(currentRegistration)
}

const subscribe = (onChange: () => void) => {
  listener = onChange
  return () => {
    listener = () => undefined
  }
}

/** A way to switch to a new version of the app, once it is on the device. It loads the page again. */
export const useNewVersion = () =>
  useSyncExternalStore(subscribe, () => isReady) ? switchVersion : undefined
