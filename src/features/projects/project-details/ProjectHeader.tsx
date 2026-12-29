import type { ReactNode } from 'react'
import { Button } from '../../../components/button/Button'
import { DateField, NumberField, SelectField, TextField } from '../../../components/field/Field'
import { StarIcon } from '../../../components/icon/StarIcon'
import { PageHeader } from '../../../components/layout/page-header/PageHeader'
import { ProjectType } from '../../../enums/projectType'
import { WeavingKind } from '../../../enums/weavingKind'
import type { Project } from '../api/projectQueries'
import { useProjectAutosave, useWeavingAutosave } from '../api/projectSaving'
import {
  fiberLabels,
  projectTypeLabels,
  titleOrPlaceholder,
  weavingKindLabels,
} from '../projectLabels'
import styles from './ProjectHeader.module.css'

/** The project's main details, shown above everything else and saved as they are edited. */
export const ProjectHeader = ({
  project: loadedProject,
  onDelete,
}: {
  project: Project
  onDelete: () => Promise<unknown>
}) => {
  const { changes, change } = useProjectAutosave(loadedProject.id)
  const project = { ...loadedProject, ...changes }
  const title = titleOrPlaceholder(project.title)
  const fiberField = (
    <SelectField
      label="Fiber"
      emptyLabel="Not set"
      choiceLabels={fiberLabels}
      value={project.fiber}
      onChange={(fiber) => change({ fiber })}
    />
  )

  return (
    <>
      <PageHeader
        title={title}
        showBackLink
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
          isLabelHidden
          placeholder="One line summary"
          value={project.summary}
          onChange={(summary) => change({ summary })}
        />
        <TextField
          label="Description"
          isLabelHidden
          isMultiline
          placeholder="Add a longer description…"
          value={project.description}
          onChange={(description) => change({ description })}
        />
        <div className={styles.row}>
          <span className={styles.type}>{projectTypeLabels[project.type]}</span>
          {project.type === ProjectType.weaving ? (
            <WeavingFields project={loadedProject}>{fiberField}</WeavingFields>
          ) : (
            fiberField
          )}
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

/** Shows only the fields that fit the kind of weaving. The others keep their values. */
const WeavingFields = ({
  project,
  children,
}: {
  project: Project
  /** Shown after the kind. */
  children: ReactNode
}) => {
  const { changes, change } = useWeavingAutosave(project.id)
  const details = { ...defaultWeavingDetails, ...project.weaving_details, ...changes }

  return (
    <>
      <SelectField
        label="Kind"
        choiceLabels={weavingKindLabels}
        value={details.kind}
        onChange={(kind) => change({ kind })}
      />
      {children}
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
      <div className={styles.structure}>
        <TextField
          label="Structure"
          placeholder="Weaving structure"
          value={details.structure}
          onChange={(structure) => change({ structure })}
        />
      </div>
    </>
  )
}
