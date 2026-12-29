import { useQuery } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router'
import { Button } from '../../../components/button/Button'
import { NotFoundPage } from '../../../components/layout/messages/NotFoundPage'
import { PageHeader } from '../../../components/layout/page-header/PageHeader'
import { StatusMessage } from '../../../components/layout/messages/StatusMessage'
import { titleOrPlaceholder } from '../projectLabels'
import { useDeleteProject } from '../api/projectMutations'
import { projectQuery } from '../api/projectQueries'

export const ProjectDetailPage = () => {
  const { projectId = '' } = useParams()
  const navigate = useNavigate()
  const deleteProject = useDeleteProject(projectId, () => {
    // Replaced, so the back button does not return to a project that is gone.
    void navigate('/', { replace: true })
  })
  const { data: project, isError, isPending } = useQuery(projectQuery(projectId))

  if (isPending) return <StatusMessage>Loading…</StatusMessage>
  if (isError) return <StatusMessage isError>This project could not be loaded.</StatusMessage>
  if (!project) return <NotFoundPage />

  return (
    <>
      <PageHeader title={titleOrPlaceholder(project.title)} showBackLink>
        <Button
          variant="warning"
          busyLabel="Deleting…"
          confirmation={{
            title: `Delete “${titleOrPlaceholder(project.title)}”?`,
            message: 'Everything in this project is deleted too. This cannot be undone.',
            failureMessage: 'The project could not be deleted. Try again.',
            onConfirm: () => deleteProject.mutateAsync(),
          }}
        >
          Delete project
        </Button>
      </PageHeader>
      <StatusMessage>Planning, progress and finishing details will go here.</StatusMessage>
    </>
  )
}
