import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { NotFoundPage } from '../../../components/layout/messages/NotFoundPage'
import { LoadingMessage } from '../../../components/layout/messages/LoadingMessage'
import { StatusMessage } from '../../../components/layout/messages/StatusMessage'
import { PageHeader } from '../../../components/layout/page-header/PageHeader'
import { useDyeingDetails } from '../api/dyeing/dyeingSaving'
import { useProjectItems } from '../api/projectItems'
import { type Project, projectQuery } from '../api/projectQueries'
import { useWeavingDetails } from '../api/projectSaving'
import { useSpinningDetails } from '../api/spinning/spinningSaving'
import { titleOrPlaceholder } from '../projectLabels'
import { useProjectContent } from './content/useProjectContent'
import { LayoutEditor } from './editor/LayoutEditor'

/** Where a project's pages are arranged, before they are saved as a PDF. */
export const PdfExportPage = () => {
  const { projectId = '' } = useParams()
  const { data: project, isPending, isLoadingError } = useQuery(projectQuery(projectId))

  if (isPending) return <LoadingMessage />
  if (isLoadingError)
    return <StatusMessage isError>This project could not be loaded.</StatusMessage>
  if (!project) return <NotFoundPage />

  return (
    <>
      <PageHeader
        title={`PDF of ${titleOrPlaceholder(project.title)}`}
        showBackLink
        backAddress={`/projects/${project.id}`}
        backLabel="Back to project"
      />
      <ProjectPages project={project} />
    </>
  )
}

const ProjectPages = ({ project }: { project: Project }) => {
  const { items, hasFailed } = useProjectContent(project)
  const { details } = useWeavingDetails(project)
  const { details: spinningDetails } = useSpinningDetails(project)
  const { details: dyeingDetails } = useDyeingDetails(project)
  const fibers = useProjectItems(project, 'spinning_fibers')
  if (hasFailed)
    return <StatusMessage isError>The project’s content could not be loaded.</StatusMessage>
  if (!items) return <LoadingMessage />
  return (
    <LayoutEditor
      printed={{ project, details, spinningDetails, dyeingDetails, fibers }}
      items={items}
    />
  )
}
