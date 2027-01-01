import { useMemo } from 'react'
import { useUnsavedChanges } from '../../../services/autosave/useAutosave'
import { defaultDyeingDetails, type DyeingChanges, dyeingSaveKey } from './dyeing/dyeingSaving'
import type { ListedProject } from './projectQueries'
import {
  defaultWeavingDetails,
  type ProjectChanges,
  sharedSaveKey,
  type WeavingChanges,
  weavingSaveKey,
} from './projectSaving'
import { compareSortKeys } from './sortKeys'
import {
  defaultSpinningDetails,
  type SpinningChanges,
  spinningSaveKey,
} from './spinning/spinningSaving'

/** The listed projects in their manual order, with unsaved edits and moves, so that sorting and filtering match what the cards show. */
export const useEditedProjects = (projects: ListedProject[]) => {
  const sharedChanges = useUnsavedChanges<ProjectChanges>(
    projects.map((project) => sharedSaveKey(project.id)),
  )
  const weavingChanges = useUnsavedChanges<WeavingChanges>(
    projects.map((project) => weavingSaveKey(project.id)),
  )
  const spinningChanges = useUnsavedChanges<SpinningChanges>(
    projects.map((project) => spinningSaveKey(project.id)),
  )
  const dyeingChanges = useUnsavedChanges<DyeingChanges>(
    projects.map((project) => dyeingSaveKey(project.id)),
  )
  return useMemo(
    () =>
      projects
        .map((project, index) => ({
          ...project,
          ...sharedChanges[index],
          weaving_details: {
            ...defaultWeavingDetails,
            ...project.weaving_details,
            ...weavingChanges[index],
          },
          spinning_details: {
            ...defaultSpinningDetails,
            ...project.spinning_details,
            ...spinningChanges[index],
          },
          dyeing_details: {
            ...defaultDyeingDetails,
            ...project.dyeing_details,
            ...dyeingChanges[index],
          },
        }))
        .sort(compareSortKeys),
    [projects, sharedChanges, weavingChanges, spinningChanges, dyeingChanges],
  )
}

export type EditedListedProject = ReturnType<typeof useEditedProjects>[number]
