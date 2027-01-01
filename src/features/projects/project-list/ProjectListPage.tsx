import { useQuery } from '@tanstack/react-query'
import { ButtonLink } from '../../../components/button/Button'
import { SortableCardGrid } from '../../../components/card/SortableCards'
import { PageHeader } from '../../../components/layout/page-header/PageHeader'
import { LoadingMessage } from '../../../components/layout/messages/LoadingMessage'
import { StatusMessage } from '../../../components/layout/messages/StatusMessage'
import { Section } from '../../../components/section/Section'
import { ProjectType } from '../../../enums/projectType'
import { projectTypeLabels } from '../projectLabels'
import styles from './ProjectListPage.module.css'
import { useEditedProjects } from '../api/listedProjects'
import { type ListedProject, projectListQuery } from '../api/projectQueries'
import { useMoveProject } from '../api/projectSaving'
import { matchesFilters } from './controls/projectFilters'
import { ProjectListControls } from './controls/ProjectListControls'
import { ProjectSort, sortProjects } from './controls/projectSorting'
import { useProjectListChoices } from './controls/useProjectListChoices'
import { NewProjectButton } from './new-project/NewProjectButton'
import { ProjectCard } from './ProjectCard'

export const ProjectListPage = () => {
  const { data: projects } = useQuery(projectListQuery)

  return (
    <>
      {/* Firefox on the iPhone names a Home Screen icon after the tab, so this is the short name in index.html. */}
      <PageHeader title="My projects" tabTitle="Fiber Binder">
        <ButtonLink to="/yarn-library">Yarn library</ButtonLink>
        <NewProjectButton projects={projects} />
      </PageHeader>
      <ProjectSections />
    </>
  )
}

const ProjectSections = () => {
  const { data: projects, isLoadingError } = useQuery(projectListQuery)

  if (isLoadingError)
    return <StatusMessage isError>Your projects could not be loaded.</StatusMessage>
  if (!projects) return <LoadingMessage />
  if (projects.length === 0) return <StatusMessage>No projects yet.</StatusMessage>

  return <SortedProjects projects={projects} />
}

const SortedProjects = ({ projects: loadedProjects }: { projects: ListedProject[] }) => {
  const projects = useEditedProjects(loadedProjects)
  const moveProject = useMoveProject(projects)
  const choices = useProjectListChoices()
  const shownProjects = projects.filter((project) => matchesFilters(project, choices.filters))

  return (
    <>
      <ProjectListControls
        choices={choices}
        hasSeveralTypes={new Set(projects.map((project) => project.type)).size > 1}
      />
      {shownProjects.length === 0 && <StatusMessage>No projects match the filters.</StatusMessage>}
      {Object.values(ProjectType).map((type) => {
        const projectsOfType = shownProjects.filter((project) => project.type === type)
        if (projectsOfType.length === 0) return null
        return (
          <div key={type} className={styles.type} data-type={type}>
            <Section title={projectTypeLabels[type]}>
              <SortableCardGrid
                onMove={(oldIndex, newIndex) => moveProject(projectsOfType, oldIndex, newIndex)}
              >
                {sortProjects(projectsOfType, choices.sort).map((project, index) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    index={index}
                    canMove={choices.sort === ProjectSort.manual && projectsOfType.length > 1}
                  />
                ))}
              </SortableCardGrid>
            </Section>
          </div>
        )
      })}
    </>
  )
}
