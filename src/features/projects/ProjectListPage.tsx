import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import buttonStyles from '../../components/button/Button.module.css'
import { PageHeader } from '../../components/layout/PageHeader'
import { StatusMessage } from '../../components/layout/StatusMessage'
import { ProjectType } from '../../enums/projectType'
import { NewProjectButton } from './NewProjectButton'
import { projectStatusLabels, projectTypeLabels, titleOrPlaceholder } from './projectLabels'
import styles from './ProjectListPage.module.css'
import { projectListQuery } from './projectQueries'

export const ProjectListPage = () => (
  <>
    <PageHeader title="My projects">
      <Link to="/yarn-library" className={buttonStyles.button}>
        Yarn library
      </Link>
      <NewProjectButton />
    </PageHeader>
    <ProjectSections />
  </>
)

const ProjectSections = () => {
  const { data: projects, isError } = useQuery(projectListQuery)

  if (isError) return <StatusMessage isError>Your projects could not be loaded.</StatusMessage>
  if (!projects) return <StatusMessage>Loading…</StatusMessage>
  if (projects.length === 0) return <StatusMessage>No projects yet.</StatusMessage>

  return Object.values(ProjectType).map((type) => {
    const projectsOfType = projects.filter((project) => project.type === type)
    if (projectsOfType.length === 0) return null
    return (
      <section key={type} className={styles.section} data-type={type}>
        <h2>{projectTypeLabels[type]}</h2>
        <ul className={styles.list}>
          {projectsOfType.map((project) => (
            <li key={project.id}>
              <Link to={`/projects/${project.id}`} className={styles.card}>
                {titleOrPlaceholder(project.title)}
                <span className={styles.status}>{projectStatusLabels[project.status]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    )
  })
}
