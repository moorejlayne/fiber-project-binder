import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../../../../components/button/Button'
import { Dialog } from '../../../../components/dialog/Dialog'
import { StatusMessage } from '../../../../components/layout/messages/StatusMessage'
import { ProjectType } from '../../../../enums/projectType'
import { useCreateProject } from '../../api/projectMutations'
import type { ListedProject } from '../../api/projectQueries'
import { compareSortKeys } from '../../api/sortKeys'
import { newProjectState } from '../../newProjectState'
import { projectTypeLabels } from '../../projectLabels'
import styles from './NewProjectButton.module.css'

/** Dyeing projects have no fields of their own yet. */
const typesToCreate = [ProjectType.weaving, ProjectType.spinning]

/** Asks for the type of project, then creates and opens it. */
export const NewProjectButton = ({
  projects,
}: {
  /** All of them, or undefined while they load. */
  projects: ListedProject[] | undefined
}) => {
  const navigate = useNavigate()
  const createProject = useCreateProject()
  const [isChoosing, setIsChoosing] = useState(false)
  const close = () => {
    createProject.reset()
    setIsChoosing(false)
  }

  return (
    <>
      <Button
        variant="primary"
        // Waits for the list, which decides where the new project goes.
        disabled={!projects}
        onClick={() => setIsChoosing(true)}
      >
        + New project
      </Button>
      {isChoosing && (
        <Dialog
          title="New project"
          onClose={close}
          actions={
            <Button disabled={createProject.isPending} onClick={close}>
              Cancel
            </Button>
          }
        >
          <div className={styles.types}>
            {typesToCreate.map((type) => (
              <Button
                key={type}
                variant="choice"
                disabled={createProject.isPending}
                isBusy={createProject.isPending && createProject.variables.type === type}
                busyLabel="Creating…"
                onClick={() =>
                  createProject.mutate(
                    {
                      type,
                      firstSortKey: projects?.toSorted(compareSortKeys)[0]?.sort_key ?? null,
                    },
                    {
                      onSuccess: (project) =>
                        navigate(`/projects/${project.id}`, { state: newProjectState }),
                    },
                  )
                }
              >
                {projectTypeLabels[type]}
              </Button>
            ))}
          </div>
          {createProject.isError && (
            <StatusMessage isError>The project could not be created. Try again.</StatusMessage>
          )}
        </Dialog>
      )}
    </>
  )
}
