import { Button } from '../../../components/button/Button'
import { confirmProjectDeletion } from '../api/projectDeletion'
import styles from './DeleteProject.module.css'

/** The last thing on a project's page, set apart so that nobody presses it by accident. */
export const DeleteProject = ({
  title,
  onDelete,
}: {
  title: string
  onDelete: () => Promise<unknown>
}) => (
  <section aria-label="Delete this project" className={styles.box}>
    <div>
      <h2>Delete this project</h2>
      <p>Everything in it is deleted too.</p>
    </div>
    <Button
      variant="warning"
      busyLabel="Deleting…"
      confirmation={confirmProjectDeletion(title, onDelete)}
    >
      Delete project
    </Button>
  </section>
)
