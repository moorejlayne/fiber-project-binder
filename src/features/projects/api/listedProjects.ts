import { useMemo } from 'react'
import { useUnsavedChanges } from '../../../services/autosave/useAutosave'
import type { ListedProject } from './projectQueries'
import {
  defaultWeavingDetails,
  type ProjectChanges,
  sharedSaveKey,
  type WeavingChanges,
  weavingSaveKey,
} from './projectSaving'

/** The listed projects with their unsaved edits, so that sorting and filtering match what the cards show. */
export const useEditedProjects = (projects: ListedProject[]) => {
  const sharedChanges = useUnsavedChanges<ProjectChanges>(
    projects.map((project) => sharedSaveKey(project.id)),
  )
  const weavingChanges = useUnsavedChanges<WeavingChanges>(
    projects.map((project) => weavingSaveKey(project.id)),
  )
  return useMemo(
    () =>
      projects.map((project, index) => ({
        ...project,
        ...sharedChanges[index],
        weaving_details: {
          ...defaultWeavingDetails,
          ...project.weaving_details,
          ...weavingChanges[index],
        },
      })),
    [projects, sharedChanges, weavingChanges],
  )
}

export type EditedListedProject = ReturnType<typeof useEditedProjects>[number]
