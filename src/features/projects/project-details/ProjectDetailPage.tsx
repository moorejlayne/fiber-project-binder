import { useQuery } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router'
import { NotFoundPage } from '../../../components/layout/messages/NotFoundPage'
import { StatusMessage } from '../../../components/layout/messages/StatusMessage'
import { useDeleteProject } from '../api/projectMutations'
import { projectQuery } from '../api/projectQueries'
import { ProjectHeader } from './ProjectHeader'

export const ProjectDetailPage = () => {
  const { projectId = '' } = useParams()
  const navigate = useNavigate()
  const deleteProject = useDeleteProject(projectId, () => {
    // Replaced, so the back button does not return to a project that is gone.
    void navigate('/', { replace: true })
  })
  const { data: project, isPending, isLoadingError } = useQuery(projectQuery(projectId))

  if (isPending) return <StatusMessage>Loading…</StatusMessage>
  // Only the first load. If a later reload fails, the page stays, with what is being typed.
  if (isLoadingError)
    return <StatusMessage isError>This project could not be loaded.</StatusMessage>
  if (!project) return <NotFoundPage />

  return (
    <>
      <ProjectHeader project={project} onDelete={() => deleteProject.mutateAsync()} />
      <StatusMessage>Notes, progress and finishing details will go here.</StatusMessage>
    </>
  )
}
