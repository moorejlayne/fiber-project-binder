import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { NotFoundPage } from '../../../components/layout/messages/NotFoundPage'
import { LoadingMessage } from '../../../components/layout/messages/LoadingMessage'
import { StatusMessage } from '../../../components/layout/messages/StatusMessage'
import { TabList, TabPanel } from '../../../components/tabs/Tabs'
import { ProjectStatus } from '../../../enums/projectStatus'
import { useDeleteProject } from '../api/projectMutations'
import { type Project, projectQuery } from '../api/projectQueries'
import { useProjectAutosave } from '../api/projectSaving'
import { isNewProjectState } from '../newProjectState'
import { titleOrPlaceholder } from '../projectLabels'
import { DeleteProject } from './DeleteProject'
import styles from './ProjectDetailPage.module.css'
import { ProjectHeader } from './ProjectHeader'
import { ProjectTabContent } from './tabs/ProjectTabContent'

export const ProjectDetailPage = () => {
  const { projectId = '' } = useParams()
  const { data: project, isPending, isLoadingError } = useQuery(projectQuery(projectId))

  if (isPending) return <LoadingMessage />
  // Only the first load. If a later reload fails, the page stays, with what is being typed.
  if (isLoadingError)
    return <StatusMessage isError>This project could not be loaded.</StatusMessage>
  if (!project) return <NotFoundPage />

  // The key starts each project on the tab for its own status.
  return <ProjectDetails key={project.id} project={project} />
}

/** Each status has its own tab. */
const tabLabels: Record<ProjectStatus, string> = {
  [ProjectStatus.planning]: 'Planning',
  [ProjectStatus.inProgress]: 'Progress Log',
  [ProjectStatus.completed]: 'Completed',
}

const tabGroupId = 'project'

const ProjectDetails = ({ project: loadedProject }: { project: Project }) => {
  const navigate = useNavigate()
  const { state } = useLocation()
  const deleteProject = useDeleteProject(loadedProject.id, () => {
    // Replaced, so the back button does not return to a project that is gone.
    void navigate('/', { replace: true })
  })
  const { changes, change } = useProjectAutosave(loadedProject.id)
  const project = { ...loadedProject, ...changes }
  const [selectedTab, setSelectedTab] = useState(project.status)

  return (
    <>
      <div className={styles.pinned}>
        <ProjectHeader
          project={project}
          startsWithDetails={isNewProjectState(state)}
          onChange={(edited) => {
            change(edited)
            if (edited.status) setSelectedTab(edited.status)
          }}
        />
        <div className={styles.tabs}>
          <TabList
            groupId={tabGroupId}
            label="Project"
            tabLabels={tabLabels}
            selectedTab={selectedTab}
            onSelect={setSelectedTab}
          />
        </div>
      </div>
      <TabPanel groupId={tabGroupId} selectedTab={selectedTab}>
        <ProjectTabContent project={project} tab={selectedTab} />
      </TabPanel>
      <DeleteProject
        title={titleOrPlaceholder(project.title)}
        onDelete={() => deleteProject.mutateAsync()}
      />
    </>
  )
}
