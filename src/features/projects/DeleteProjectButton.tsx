import { useState } from 'react'
import { useNavigate } from 'react-router'
import buttonStyles from '../../components/button/Button.module.css'
import { ConfirmDialog } from '../../components/dialog/ConfirmDialog'
import { titleOrPlaceholder } from './projectLabels'
import { useDeleteProject } from './projectMutations'

export const DeleteProjectButton = ({ project }: { project: { id: string; title: string } }) => {
  const [isConfirming, setIsConfirming] = useState(false)
  const navigate = useNavigate()
  const deleteProject = useDeleteProject(project.id, () => {
    // Replaced, so the back button does not return to a project that is gone.
    void navigate('/', { replace: true })
  })

  return (
    <>
      <button type="button" className={buttonStyles.button} onClick={() => setIsConfirming(true)}>
        Delete project
      </button>
      {isConfirming && (
        <ConfirmDialog
          title={`Delete “${titleOrPlaceholder(project.title)}”?`}
          confirmLabel={deleteProject.isPending ? 'Deleting…' : 'Delete project'}
          isBusy={deleteProject.isPending}
          errorMessage={
            deleteProject.isError ? 'The project could not be deleted. Try again.' : undefined
          }
          onConfirm={() => deleteProject.mutate()}
          onCancel={() => {
            deleteProject.reset()
            setIsConfirming(false)
          }}
        >
          Everything in this project is deleted too. This cannot be undone.
        </ConfirmDialog>
      )}
    </>
  )
}
