import { Link, useNavigate } from 'react-router'
import { Button } from '../../../components/button/Button'
import { SortableCard } from '../../../components/card/SortableCards'
import { PdfIcon } from '../../../components/icon/PdfIcon'
import { StarIcon } from '../../../components/icon/StarIcon'
import { TrashIcon } from '../../../components/icon/TrashIcon'
import { ProjectType } from '../../../enums/projectType'
import { WeavingKind } from '../../../enums/weavingKind'
import type { EditedListedProject } from '../api/listedProjects'
import { confirmProjectDeletion } from '../api/projectDeletion'
import { useDeleteProject } from '../api/projectMutations'
import { useProjectAutosave } from '../api/projectSaving'
import { Photo } from '../photos/Photo'
import { DraftPreview } from '../wifs/DraftPreview'
import { ProjectStatusField } from '../project-status/ProjectStatusField'
import {
  dyeTypeLabels,
  fiberLabels,
  formatCount,
  formatProjectDate,
  titleOrPlaceholder,
  weavingKindLabels,
} from '../projectLabels'
import styles from './ProjectCard.module.css'

/** A project in the list. Clicking anywhere but its controls opens the project. */
export const ProjectCard = ({
  project,
  index,
  canMove,
}: {
  project: EditedListedProject
  /** Its place among the cards of its type. */
  index: number
  canMove: boolean
}) => {
  const { change } = useProjectAutosave(project.id)
  const navigate = useNavigate()
  const deleteProject = useDeleteProject(project.id)
  const title = titleOrPlaceholder(project.title)
  const coverPath = project.cover_photo?.thumbnail_path

  return (
    <SortableCard
      id={project.id}
      index={index}
      canMove={canMove}
      moveLabel="Move project"
      picture={
        project.cover_wif_id ? (
          <DraftPreview wifId={project.cover_wif_id} description="" />
        ) : (
          coverPath && <Photo path={coverPath} description="" />
        )
      }
      actions={
        <>
          <Button
            changesData
            icon={<StarIcon isFilled={project.favorite} />}
            aria-pressed={project.favorite}
            onClick={() => change({ favorite: !project.favorite })}
          >
            Favorite
          </Button>
          <Button icon={<PdfIcon />} onClick={() => void navigate(`/projects/${project.id}/pdf`)}>
            Export PDF
          </Button>
          <Button
            variant="warning"
            icon={<TrashIcon />}
            busyLabel="Deleting…"
            confirmation={confirmProjectDeletion(title, () => deleteProject.mutateAsync())}
          >
            Delete project
          </Button>
        </>
      }
    >
      <div className={styles.content}>
        <div className={styles.status}>
          <ProjectStatusField status={project.status} onChange={(status) => change({ status })} />
        </div>
        <h3 className={styles.title}>
          <Link to={`/projects/${project.id}`}>{title}</Link>
        </h3>
        {project.summary && <p className={styles.summary}>{project.summary}</p>}
        <div className={styles.metadata}>
          {project.type === ProjectType.weaving && (
            <WeavingKindLine details={project.weaving_details} />
          )}
          {project.type === ProjectType.spinning && (
            <DetailLine
              parts={[project.spinning_details.spinning_type, project.spinning_details.ply]}
            />
          )}
          {project.type === ProjectType.dyeing && (
            <DetailLine
              parts={[
                project.dyeing_details.dye_type && dyeTypeLabels[project.dyeing_details.dye_type],
                project.dyeing_details.method,
              ]}
            />
          )}
          {project.fiber && <div>{fiberLabels[project.fiber]}</div>}
          {project.project_date && (
            <time dateTime={project.project_date}>{formatProjectDate(project.project_date)}</time>
          )}
        </div>
      </div>
    </SortableCard>
  )
}

/** The kind of weaving, with the number that matters for it, such as "Multi-shaft · 8 shafts". */
const WeavingKindLine = ({ details }: { details: EditedListedProject['weaving_details'] }) => {
  const count = {
    [WeavingKind.multiShaft]: formatCount(details.shafts, 'shaft'),
    [WeavingKind.tablet]: formatCount(details.holes_per_tablet, 'hole'),
    [WeavingKind.inkle]: null,
    [WeavingKind.tapestry]: null,
  }[details.kind]
  return <DetailLine parts={[weavingKindLabels[details.kind], count]} />
}

/** Some details on one line, without the blank ones. */
const DetailLine = ({ parts }: { parts: (string | null)[] }) => {
  const text = parts.filter(Boolean).join(' · ')
  return text && <div>{text}</div>
}
