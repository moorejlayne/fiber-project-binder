import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { Button, ButtonLink } from '../../../components/button/Button'
import { CardGrid } from '../../../components/card/Card'
import { PageHeader } from '../../../components/layout/page-header/PageHeader'
import { StatusMessage } from '../../../components/layout/messages/StatusMessage'
import { Section } from '../../../components/section/Section'
import { ProjectType } from '../../../enums/projectType'
import { projectTypeLabels } from '../projectLabels'
import styles from './ProjectListPage.module.css'
import { useCreateProject } from '../api/projectMutations'
import { projectListQuery } from '../api/projectQueries'
import { ProjectCard } from './ProjectCard'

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
      <div key={type} className={styles.type} data-type={type}>
        <Section title={projectTypeLabels[type]}>
          <CardGrid>
            {projectsOfType.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </CardGrid>
        </Section>
      </div>
    )
  })
}
