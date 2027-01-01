import { useAutosaveStore, useSaveStatus } from '../../../services/autosave/useAutosave'
import { useIsOnline } from '../../../services/connection/useIsOnline'
import { Button } from '../../button/Button'
import styles from './SaveStatus.module.css'

/** Says whether edits have reached the database, or that there is no connection. Shows nothing until then. */
export const SaveStatus = () => {
  const store = useAutosaveStore()
  const status = useSaveStatus()
  const isOnline = useIsOnline()

  if (!isOnline)
    return (
      <span role="status" className={styles.status}>
        {/* Edits from just before the connection was lost. They are sent when it returns. */}
        {status === 'saving' || status === 'failed'
          ? 'Offline. Keep the app open to save your last changes'
          : 'Offline, view only'}
      </span>
    )
  if (status === 'failed')
    return (
      <span role="alert" className={`${styles.status} ${styles.failed}`}>
        Not saved
        <Button variant="tertiary" onClick={store.retry}>
          Retry
        </Button>
      </span>
    )
  return (
    <span role="status" className={styles.status}>
      {status === 'saving' && 'Saving…'}
      {status === 'saved' && 'Saved'}
    </span>
  )
}
