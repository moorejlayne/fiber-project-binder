import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import buttonStyles from '../../components/button/Button.module.css'
import { StatusMessage } from '../../components/layout/StatusMessage'
import { useCreateProject } from './projectMutations'
import { projectListQuery } from './projectQueries'

/** Creates a blank project and opens it. Waits for the list, which decides where the project goes. */
export const NewProjectButton = () => {
  const navigate = useNavigate()
  const { data: projects } = useQuery(projectListQuery)
  const createProject = useCreateProject()

  return (
    <>
      <button
        type="button"
        className={`${buttonStyles.button} ${buttonStyles.primary}`}
        disabled={!projects || createProject.isPending}
        onClick={() =>
          createProject.mutate(projects?.[0]?.sort_key ?? null, {
            onSuccess: (project) => navigate(`/projects/${project.id}`),
          })
        }
      >
        {createProject.isPending ? 'Creating…' : '+ New project'}
      </button>
      {createProject.isError && (
        <StatusMessage isError>The project could not be created. Try again.</StatusMessage>
      )}
    </>
  )
}
