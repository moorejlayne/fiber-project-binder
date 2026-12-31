import { Button } from '../../../components/button/Button'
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
      <p>Its notes, images, WIFs and yarns are deleted too.</p>
    </div>
    <Button
      variant="warning"
      busyLabel="Deleting…"
      confirmation={{
        title: `Delete “${title}”?`,
        message: 'Everything in this project is deleted too. This cannot be undone.',
        failureMessage: 'The project could not be deleted. Try again.',
        onConfirm: onDelete,
      }}
    >
      Delete project
    </Button>
  </section>
)
