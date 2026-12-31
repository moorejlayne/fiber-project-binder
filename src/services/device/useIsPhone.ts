import { useSyncExternalStore } from 'react'

/** Also by its size, held upright or sideways, because a simulated phone may still have a mouse. */
const phoneQuery = '(pointer: coarse), (max-width: 760px), (max-height: 500px)'

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(phoneQuery)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/** Whether to word things for a phone, which has no way to drop files on a page. */
export const useIsPhone = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(phoneQuery).matches)
