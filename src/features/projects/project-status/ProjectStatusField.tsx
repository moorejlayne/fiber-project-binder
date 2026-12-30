import { SelectField } from '../../../components/field/Field'
import type { ProjectStatus } from '../../../enums/projectStatus'
import { projectStatusLabels } from '../projectLabels'
import styles from './ProjectStatusField.module.css'

/** Shows a project's status after a dot in its color, and changes it. */
export const ProjectStatusField = ({
  status,
  onChange,
}: {
  status: ProjectStatus
  onChange: (status: ProjectStatus) => void
}) => (
  <span className={styles.status} data-status={status}>
    <SelectField
      label="Status"
      isLabelHidden
      choiceLabels={projectStatusLabels}
      value={status}
      onChange={onChange}
    />
  </span>
)
