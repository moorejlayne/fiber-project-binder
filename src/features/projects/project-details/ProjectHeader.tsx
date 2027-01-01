import { type ReactNode, useId, useState } from 'react'
import { Button, ButtonLink } from '../../../components/button/Button'
import { DateField, NumberField, SelectField, TextField } from '../../../components/field/Field'
import { StarIcon } from '../../../components/icon/StarIcon'
import { PageHeader } from '../../../components/layout/page-header/PageHeader'
import { ProjectType } from '../../../enums/projectType'
import { WeavingKind } from '../../../enums/weavingKind'
import type { Project } from '../api/projectQueries'
import { type ProjectChanges, useWeavingDetails } from '../api/projectSaving'
import { useDyeingDetails } from '../api/dyeing/dyeingSaving'
import { useSpinningDetails } from '../api/spinning/spinningSaving'
import { ProjectStatusField } from '../project-status/ProjectStatusField'
import {
  dyeTypeLabels,
  fiberClassLabels,
  fiberLabels,
  materialFormatLabels,
  projectTypeLabels,
  titleOrPlaceholder,
  weavingKindLabels,
} from '../projectLabels'
import styles from './ProjectHeader.module.css'
import { SpinningFibers } from './spinning/SpinningFibers'

/** The project's main details, shown above everything else and saved as they are edited. */
export const ProjectHeader = ({
  project,
  onChange: change,
  startsWithDetails,
}: {
  /** With its unsaved edits. */
  project: Project
  onChange: (edited: ProjectChanges) => void
  /** Whether the details below the title are shown before anyone presses Details. */
  startsWithDetails: boolean
}) => {
  const title = titleOrPlaceholder(project.title)
  const [showsDetails, setShowsDetails] = useState(startsWithDetails)
  const detailsId = useId()
  const fiberField = (
    <SelectField
      label="Fiber"
      emptyLabel="Not set"
      choiceLabels={fiberLabels}
      value={project.fiber}
      onChange={(fiber) => change({ fiber })}
    />
  )
  const fiberDetailsField = (
    <TextField
      label="Fiber Details"
      value={project.fiber_details}
      onChange={(details) => change({ fiber_details: details })}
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
            multiline="wraps"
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
        <span className={styles.status}>
          <ProjectStatusField status={project.status} onChange={(status) => change({ status })} />
        </span>
        <Button
          changesData
          aria-label="Favorite"
          aria-pressed={project.favorite}
          onClick={() => change({ favorite: !project.favorite })}
        >
          <StarIcon isFilled={project.favorite} />
        </Button>
        <ButtonLink to={`/projects/${project.id}/pdf`}>Export PDF</ButtonLink>
        <Button
          aria-expanded={showsDetails}
          aria-controls={detailsId}
          onClick={() => setShowsDetails(!showsDetails)}
        >
          Details <span aria-hidden="true">{showsDetails ? '▴' : '▾'}</span>
        </Button>
      </PageHeader>
      <div id={detailsId} className={styles.details} hidden={!showsDetails}>
        <TextField
          label="Summary"
          multiline="wraps"
          placeholder="Summary"
          value={project.summary}
          onChange={(summary) => change({ summary })}
        />
        <TextField
          label="Description"
          multiline="grows"
          placeholder="Project description"
          value={project.description}
          onChange={(description) => change({ description })}
        />
        {project.type === ProjectType.weaving && (
          <>
            <WeavingFields project={project} />
            <div className={styles.row}>
              {fiberField}
              <TextField
                label="Size"
                value={project.fiber_size}
                onChange={(size) => change({ fiber_size: size })}
              />
              {fiberDetailsField}
            </div>
          </>
        )}
        {project.type === ProjectType.spinning && (
          <SpinningFields project={project} fiberField={fiberField} />
        )}
        {project.type === ProjectType.dyeing && (
          <DyeingFields
            project={project}
            fiberFields={
              <>
                {fiberField}
                {fiberDetailsField}
              </>
            }
          />
        )}
      </div>
    </>
  )
}

const ProjectTypeLabel = ({ type }: { type: ProjectType }) => (
  <span className={styles.type}>{projectTypeLabels[type]}</span>
)

/** The yarn to spin. Its fibers and their weights take the place of the fiber size and details. */
const SpinningFields = ({ project, fiberField }: { project: Project; fiberField: ReactNode }) => {
  const { details, change } = useSpinningDetails(project)

  return (
    <>
      <div className={styles.typeRow}>
        <ProjectTypeLabel type={project.type} />
        <div className={styles.structure}>
          <TextField
            label="Type of spinning"
            placeholder="Such as worsted or woolen"
            value={details.spinning_type}
            onChange={(spinningType) => change({ spinning_type: spinningType })}
          />
        </div>
      </div>
      <div className={styles.row}>
        {fiberField}
        <TextField label="Ply" value={details.ply} onChange={(ply) => change({ ply })} />
        <TextField
          label="Singles thickness"
          placeholder="Such as 30 wpi"
          value={details.singles_thickness}
          onChange={(thickness) => change({ singles_thickness: thickness })}
        />
      </div>
      <div className={styles.row}>
        <TextField label="Color" value={details.color} onChange={(color) => change({ color })} />
        <NumberField
          label="Yards"
          min={0}
          max={999999}
          step="any"
          value={details.yardage_yd}
          onChange={(yards) => change({ yardage_yd: yards })}
        />
        <TextField
          label="Yarn thickness"
          placeholder="Such as 14 wpi"
          value={details.yarn_thickness}
          onChange={(thickness) => change({ yarn_thickness: thickness })}
        />
      </div>
      <SpinningFibers project={project} />
    </>
  )
}

/** What is dyed, and with which kind of dye. */
const DyeingFields = ({ project, fiberFields }: { project: Project; fiberFields: ReactNode }) => {
  const { details, change } = useDyeingDetails(project)

  return (
    <>
      <div className={styles.typeRow}>
        <ProjectTypeLabel type={project.type} />
        <div className={styles.structure}>
          <TextField
            label="Method"
            placeholder="Such as immersion, hand painting or ice dyeing"
            value={details.method}
            onChange={(method) => change({ method })}
          />
        </div>
      </div>
      <div className={styles.row}>
        <SelectField
          label="Dye type"
          emptyLabel="Not set"
          choiceLabels={dyeTypeLabels}
          value={details.dye_type}
          onChange={(dyeType) => change({ dye_type: dyeType })}
        />
        <SelectField
          label="Format"
          emptyLabel="Not set"
          choiceLabels={materialFormatLabels}
          value={details.material_format}
          onChange={(format) => change({ material_format: format })}
        />
        <NumberField
          label="Dry weight (g)"
          min={0}
          max={999999}
          step="any"
          value={details.dry_weight_g}
          onChange={(grams) => change({ dry_weight_g: grams })}
        />
      </div>
      <div className={styles.row}>
        <SelectField
          label="Fiber type"
          emptyLabel="Not set"
          choiceLabels={fiberClassLabels}
          value={details.fiber_class}
          onChange={(fiberClass) => change({ fiber_class: fiberClass })}
        />
        {fiberFields}
      </div>
    </>
  )
}

/** Shows only the fields that fit the kind of weaving. The others keep their values. */
const WeavingFields = ({ project }: { project: Project }) => {
  const { details, change } = useWeavingDetails(project)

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
