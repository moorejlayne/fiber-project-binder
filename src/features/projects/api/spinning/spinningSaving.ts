import { useQueryClient } from '@tanstack/react-query'
import { useAutosave } from '../../../../services/autosave/useAutosave'
import { supabase } from '../../../../services/supabase/client'
import type { TablesUpdate } from '../../../../services/supabase/database.types'
import { updateLoadedData } from '../loadedData'
import type { ProjectItem } from '../projectItems'
import { type Project, projectQuery, spinningDetailColumns } from '../projectQueries'
import { projectSaveKey, updateListedProject } from '../projectSaving'

export type SpinningDetails = NonNullable<Project['spinning_details']>
export type SpinningChanges = Omit<TablesUpdate<'spinning_details'>, 'project_id' | 'owner_id'>

/** What a project shows until its first edit creates its row. */
export const defaultSpinningDetails: SpinningDetails = {
  spinning_type: '',
  ply: '',
  singles_thickness: '',
  yarn_thickness: '',
  yardage_yd: null,
  color: '',
  wet_finishing: '',
}

export const spinningSaveKey = (projectId: string) => `${projectSaveKey(projectId)}spinning`

/** The fields that only spinning projects have, with their unsaved edits. Saves them as they change. */
export const useSpinningDetails = ({ id: projectId, spinning_details: loadedDetails }: Project) => {
  const queryClient = useQueryClient()
  const { changes, change } = useAutosave<SpinningChanges>(
    spinningSaveKey(projectId),
    async (changes) => {
      const { data } = await supabase
        .from('spinning_details')
        .upsert({ ...changes, project_id: projectId })
        .select(spinningDetailColumns)
        .single()
        .throwOnError()
      await updateLoadedData(
        queryClient,
        projectQuery(projectId).queryKey,
        (project) => project && { ...project, spinning_details: data },
      )
      await updateListedProject(queryClient, projectId, { spinning_details: data })
    },
  )
  return { details: { ...defaultSpinningDetails, ...loadedDetails, ...changes }, change }
}

/** One of the fibers that are spun together. */
export type SpinningFiber = ProjectItem<'spinning_fibers'>
