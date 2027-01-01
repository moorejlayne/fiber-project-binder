import { useIsRestoring } from '@tanstack/react-query'
import { useIsOnline } from '../../../services/connection/useIsOnline'
import { notSavedText } from './notSavedText'
import { StatusMessage } from './StatusMessage'

/** In place of something that is not there yet. Without a connection, it says that it will not come. */
export const LoadingMessage = ({
  isQuiet = false,
}: {
  /** Shows nothing while loading, for a part of a page. */
  isQuiet?: boolean
}) => {
  const isOnline = useIsOnline()
  // What is saved on the device also takes a moment to appear.
  const isRestoring = useIsRestoring()
  if (!isOnline && !isRestoring) return <StatusMessage>{notSavedText}</StatusMessage>
  return isQuiet ? null : <StatusMessage>Loading…</StatusMessage>
}
