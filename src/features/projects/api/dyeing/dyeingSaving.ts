import { useQueryClient } from '@tanstack/react-query'
import { useAutosave } from '../../../../services/autosave/useAutosave'
import { supabase } from '../../../../services/supabase/client'
import type { TablesUpdate } from '../../../../services/supabase/database.types'
import { updateLoadedData } from '../loadedData'
import type { ProjectItem } from '../projectItems'
import { type Project, projectQuery, dyeingDetailColumns } from '../projectQueries'
import { projectSaveKey, updateListedProject } from '../projectSaving'

export type DyeingDetails = NonNullable<Project['dyeing_details']>
export type DyeingChanges = Omit<TablesUpdate<'dyeing_details'>, 'project_id' | 'owner_id'>

/** What a project shows until its first edit creates its row. */
export const defaultDyeingDetails: DyeingDetails = {
  dye_type: null,
  method: '',
  fiber_class: null,
  material_format: null,
  dry_weight_g: null,
  wet_finishing: '',
}

export const dyeingSaveKey = (projectId: string) => `${projectSaveKey(projectId)}dyeing`

/** The fields that only dyeing projects have, with their unsaved edits. Saves them as they change. */
export const useDyeingDetails = ({ id: projectId, dyeing_details: loadedDetails }: Project) => {
  const queryClient = useQueryClient()
  const { changes, change } = useAutosave<DyeingChanges>(
    dyeingSaveKey(projectId),
    async (changes) => {
      const { data } = await supabase
        .from('dyeing_details')
        .upsert({ ...changes, project_id: projectId })
        .select(dyeingDetailColumns)
        .single()
        .throwOnError()
      await updateLoadedData(
        queryClient,
        projectQuery(projectId).queryKey,
        (project) => project && { ...project, dyeing_details: data },
      )
      await updateListedProject(queryClient, projectId, { dyeing_details: data })
    },
  )
  return { details: { ...defaultDyeingDetails, ...loadedDetails, ...changes }, change }
}

export type Dye = ProjectItem<'dyes'>
export type DyeingStep = ProjectItem<'dyeing_steps'>
