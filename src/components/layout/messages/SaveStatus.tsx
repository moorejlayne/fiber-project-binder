import { useAutosaveStore, useSaveStatus } from '../../../services/autosave/useAutosave'
import { Button } from '../../button/Button'
import styles from './SaveStatus.module.css'

/** Says whether edits have reached the database. Shows nothing until the first edit. */
export const SaveStatus = () => {
  const store = useAutosaveStore()
  const status = useSaveStatus()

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
