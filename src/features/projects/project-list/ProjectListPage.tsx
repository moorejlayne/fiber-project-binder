import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router'
import { Button, ButtonLink } from '../../../components/button/Button'
import { PageHeader } from '../../../components/layout/page-header/PageHeader'
import { StatusMessage } from '../../../components/layout/messages/StatusMessage'
import { ProjectType } from '../../../enums/projectType'
import { projectStatusLabels, projectTypeLabels, titleOrPlaceholder } from '../projectLabels'
import styles from './ProjectListPage.module.css'
import { useCreateProject } from '../api/projectMutations'
import { projectListQuery } from '../api/projectQueries'

export const ProjectListPage = () => {
  const navigate = useNavigate()
  const { data: projects } = useQuery(projectListQuery)
  const createProject = useCreateProject()

  return (
    <>
      <PageHeader title="My projects">
        <ButtonLink to="/yarn-library">Yarn library</ButtonLink>
        <Button
          variant="primary"
          // Waits for the list, which decides where the new project goes.
          disabled={!projects}
          isBusy={createProject.isPending}
          busyLabel="Creating…"
          onClick={() =>
            createProject.mutate(projects?.[0]?.sort_key ?? null, {
              onSuccess: (project) => navigate(`/projects/${project.id}`),
            })
          }
        >
          + New project
        </Button>
      </PageHeader>
      {createProject.isError && (
        <StatusMessage isError>The project could not be created. Try again.</StatusMessage>
      )}
      <ProjectSections />
    </>
  )
}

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
