import { onlineManager } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'

// It only hears about changes, and would otherwise take an app that opens offline to be online.
onlineManager.setOnline(navigator.onLine)

const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange)

/**
 * Whether there is a connection. Without one, projects can be viewed but not changed. The browser only
 * knows whether it is connected to a network, so a request can still fail while this is true.
 */
export const useIsOnline = () => useSyncExternalStore(subscribe, () => onlineManager.isOnline())
