import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { NotFoundPage } from '../../components/layout/NotFoundPage'
import { PageHeader } from '../../components/layout/PageHeader'
import { StatusMessage } from '../../components/layout/StatusMessage'
import { DeleteProjectButton } from './DeleteProjectButton'
import { titleOrPlaceholder } from './projectLabels'
import { projectQuery } from './projectQueries'

export const ProjectDetailPage = () => {
  const { projectId = '' } = useParams()
  const { data: project, isError, isPending } = useQuery(projectQuery(projectId))

  if (isPending) return <StatusMessage>Loading…</StatusMessage>
  if (isError) return <StatusMessage isError>This project could not be loaded.</StatusMessage>
  if (!project) return <NotFoundPage />

  return (
    <>
      <PageHeader title={titleOrPlaceholder(project.title)} showBackLink>
        <DeleteProjectButton project={project} />
      </PageHeader>
      <StatusMessage>Planning, progress and finishing details will go here.</StatusMessage>
    </>
  )
}
