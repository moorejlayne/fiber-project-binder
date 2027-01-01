import { useSyncExternalStore } from 'react'

/** What Chrome and Edge send when the app can be installed. TypeScript does not know it. */
type InstallEvent = Event & { prompt: () => Promise<unknown> }

let installEvent: InstallEvent | null = null
const listeners = new Set<() => void>()

const setInstallEvent = (event: InstallEvent | null) => {
  installEvent = event
  listeners.forEach((listener) => listener())
}

// From the start, because the browser sends it only once, often before the page is drawn.
window.addEventListener('beforeinstallprompt', (event) => {
  // The browser would otherwise show its own banner too.
  event.preventDefault()
  setInstallEvent(event as InstallEvent)
})
window.addEventListener('appinstalled', () => setInstallEvent(null))

const subscribe = (onChange: () => void) => {
  listeners.add(onChange)
  return () => {
    listeners.delete(onChange)
  }
}

const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches

/** An iPad says that it is a Mac, but no Mac has a touch screen. */
const isIphoneOrIpad = () =>
  /iPhone|iPad/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

/** Other browsers on a Mac leave out either "Version" or "Safari". */
const isSafariOnMac = () => /Macintosh.*Version\/.*Safari\//.test(navigator.userAgent)

/** Where the app goes when someone installs it by following steps, which differ. */
const findStepsPlace = () => {
  if (isInstalled()) return undefined
  if (isIphoneOrIpad()) return 'homeScreen'
  return isSafariOnMac() ? 'dock' : undefined
}

/** How the app can be installed here. Both are undefined if it is installed already, or the browser cannot. */
export const useInstallation = () => {
  const event = useSyncExternalStore(subscribe, () => installEvent)
  return {
    /** Undefined unless the browser can ask. */
    ask:
      event && !isInstalled()
        ? async () => {
            await event.prompt()
            // It works only once. The browser sends another if the answer was no.
            setInstallEvent(null)
          }
        : undefined,
    /** Apple's browsers have no way to ask, only steps to follow. */
    stepsPlace: findStepsPlace(),
  }
}
