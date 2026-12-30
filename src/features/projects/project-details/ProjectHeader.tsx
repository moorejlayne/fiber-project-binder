import { Button } from '../../../components/button/Button'
import { DateField, NumberField, SelectField, TextField } from '../../../components/field/Field'
import { StarIcon } from '../../../components/icon/StarIcon'
import { PageHeader } from '../../../components/layout/page-header/PageHeader'
import { ProjectType } from '../../../enums/projectType'
import { WeavingKind } from '../../../enums/weavingKind'
import type { Project } from '../api/projectQueries'
import { type ProjectChanges, useWeavingAutosave } from '../api/projectSaving'
import {
  fiberLabels,
  projectStatusLabels,
  projectTypeLabels,
  titleOrPlaceholder,
  weavingKindLabels,
} from '../projectLabels'
import styles from './ProjectHeader.module.css'

/** The project's main details, shown above everything else and saved as they are edited. */
export const ProjectHeader = ({
  project,
  onChange: change,
  onDelete,
}: {
  /** With its unsaved edits. */
  project: Project
  onChange: (edited: ProjectChanges) => void
  onDelete: () => Promise<unknown>
}) => {
  const title = titleOrPlaceholder(project.title)

  return (
    <>
      <PageHeader
        title={title}
        showBackLink
        isTitlePinnedOnSmallScreens
        heading={
          <TextField
            label="Title"
            isLabelHidden
            placeholder={titleOrPlaceholder('')}
            value={project.title}
            onChange={(newTitle) => change({ title: newTitle })}
          />
        }
      >
        <DateField
          label="Date"
          isLabelHidden
          value={project.project_date}
          onChange={(date) => change({ project_date: date })}
        />
        <span className={styles.status} data-status={project.status}>
          <SelectField
            label="Status"
            isLabelHidden
            choiceLabels={projectStatusLabels}
            value={project.status}
            onChange={(status) => change({ status })}
          />
        </span>
        <Button
          aria-label="Favorite"
          aria-pressed={project.favorite}
          onClick={() => change({ favorite: !project.favorite })}
        >
          <StarIcon isFilled={project.favorite} />
        </Button>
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
      </PageHeader>
      <div className={styles.details}>
        <TextField
          label="Summary"
          placeholder="Summary"
          value={project.summary}
          onChange={(summary) => change({ summary })}
        />
        <TextField
          label="Description"
          isMultiline
          placeholder="Project description"
          value={project.description}
          onChange={(description) => change({ description })}
        />
        {project.type === ProjectType.weaving ? (
          <WeavingFields project={project} />
        ) : (
          <div className={styles.row}>
            <ProjectTypeLabel type={project.type} />
          </div>
        )}
        <div className={styles.row}>
          <SelectField
            label="Fiber"
            emptyLabel="Not set"
            choiceLabels={fiberLabels}
            value={project.fiber}
            onChange={(fiber) => change({ fiber })}
          />
          <TextField
            label="Size"
            value={project.fiber_size}
            onChange={(size) => change({ fiber_size: size })}
          />
          <TextField
            label="Fiber Details"
            value={project.fiber_details}
            onChange={(details) => change({ fiber_details: details })}
          />
        </div>
      </div>
    </>
  )
}

const defaultWeavingDetails = {
  kind: WeavingKind.multiShaft,
  shafts: null,
  tablet_count: null,
  holes_per_tablet: null,
  structure: '',
}

const ProjectTypeLabel = ({ type }: { type: ProjectType }) => (
  <span className={styles.type}>{projectTypeLabels[type]}</span>
)

/** Shows only the fields that fit the kind of weaving. The others keep their values. */
const WeavingFields = ({ project }: { project: Project }) => {
  const { changes, change } = useWeavingAutosave(project.id)
  const details = { ...defaultWeavingDetails, ...project.weaving_details, ...changes }

  return (
    <>
      <div className={styles.typeRow}>
        <ProjectTypeLabel type={project.type} />
        <div className={styles.structure}>
          <TextField
            label="Structure"
            placeholder="Weaving structure"
            value={details.structure}
            onChange={(structure) => change({ structure })}
          />
        </div>
      </div>
      <div className={styles.row}>
        <SelectField
          label="Kind"
          choiceLabels={weavingKindLabels}
          value={details.kind}
          onChange={(kind) => change({ kind })}
        />
        {details.kind === WeavingKind.multiShaft && (
          <NumberField
            label="Shafts"
            min={1}
            max={999}
            value={details.shafts}
            onChange={(shafts) => change({ shafts })}
          />
        )}
        {details.kind === WeavingKind.tablet && (
          <>
            <NumberField
              label="Tablets"
              min={1}
              max={9999}
              value={details.tablet_count}
              onChange={(tabletCount) => change({ tablet_count: tabletCount })}
            />
            <NumberField
              label="Holes per tablet"
              min={1}
              max={99}
              value={details.holes_per_tablet}
              onChange={(holesPerTablet) => change({ holes_per_tablet: holesPerTablet })}
            />
          </>
        )}
      </div>
    </>
  )
}
