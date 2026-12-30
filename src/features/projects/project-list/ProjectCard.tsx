import { Link } from 'react-router'
import { Button } from '../../../components/button/Button'
import { Card } from '../../../components/card/Card'
import { StarIcon } from '../../../components/icon/StarIcon'
import { ProjectType } from '../../../enums/projectType'
import { WeavingKind } from '../../../enums/weavingKind'
import type { ListedProject } from '../api/projectQueries'
import { useProjectAutosave, useWeavingDetails } from '../api/projectSaving'
import { ProjectStatusField } from '../project-status/ProjectStatusField'
import { fiberLabels, formatProjectDate, titleOrPlaceholder } from '../projectLabels'
import styles from './ProjectCard.module.css'

/** A project in the list. Clicking anywhere but its controls opens the project. */
export const ProjectCard = ({ project: loadedProject }: { project: ListedProject }) => {
  const { changes, change } = useProjectAutosave(loadedProject.id)
  const project = { ...loadedProject, ...changes }
  const { details } = useWeavingDetails(loadedProject)
  const hasShafts = project.type === ProjectType.weaving && details.kind === WeavingKind.multiShaft
  const materials = [
    project.fiber && fiberLabels[project.fiber],
    hasShafts && details.shafts && `${details.shafts}-shaft`,
  ].filter(Boolean)

  return (
    <Card
      actions={
        <Button
          icon={<StarIcon isFilled={project.favorite} />}
          aria-pressed={project.favorite}
          onClick={() => change({ favorite: !project.favorite })}
        >
          Favorite
        </Button>
      }
    >
      <div className={styles.content}>
        <div className={styles.status}>
          <ProjectStatusField status={project.status} onChange={(status) => change({ status })} />
        </div>
        <h3 className={styles.title}>
          <Link to={`/projects/${project.id}`}>{titleOrPlaceholder(project.title)}</Link>
        </h3>
        {project.summary && <p className={styles.summary}>{project.summary}</p>}
        <div className={styles.metadata}>
          <div>{materials.join(' · ')}</div>
          {project.project_date && (
            <time dateTime={project.project_date}>{formatProjectDate(project.project_date)}</time>
          )}
        </div>
      </div>
    </Card>
  )
}
