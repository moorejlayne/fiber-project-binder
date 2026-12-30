import { notifyManager, type QueryClient, useQueryClient } from '@tanstack/react-query'
import { useAutosave } from '../../../services/autosave/useAutosave'
import { supabase } from '../../../services/supabase/client'
import type { TablesUpdate } from '../../../services/supabase/database.types'
import {
  type Project,
  projectListQuery,
  projectQuery,
  sharedDetailColumns,
  weavingDetailColumns,
} from './projectQueries'

export type ProjectChanges = Omit<TablesUpdate<'projects'>, 'id' | 'owner_id'>
type WeavingChanges = Omit<TablesUpdate<'weaving_details'>, 'project_id' | 'owner_id'>

/** Every key of a project's unsaved edits starts with this, so deleting it can drop them all. */
export const projectSaveKey = (projectId: string) => `projects/${projectId}/`

/**
 * Puts saved values into the loaded project, and waits until the page has them. The unsaved edit is
 * dropped after this, so without the wait the page would show the old values for a moment. A field
 * could then disappear while someone is typing in it.
 */
const showSaved = async (
  queryClient: QueryClient,
  projectId: string,
  savedValues: Partial<Project>,
) => {
  const { queryKey } = projectQuery(projectId)
  // A reload that started before the save would bring back the old values.
  await queryClient.cancelQueries({ queryKey, exact: true })
  queryClient.setQueryData(queryKey, (project) => project && { ...project, ...savedValues })
  await new Promise<void>((resolve) => notifyManager.schedule(resolve))
}

/** Saves the fields that every project has. */
export const useProjectAutosave = (projectId: string) => {
  const queryClient = useQueryClient()
  return useAutosave<ProjectChanges>(`${projectSaveKey(projectId)}shared`, async (changes) => {
    const { data } = await supabase
      .from('projects')
      .update(changes)
      .eq('id', projectId)
      .select(sharedDetailColumns)
      .single()
      .throwOnError()
    await showSaved(queryClient, projectId, data)
    void queryClient.invalidateQueries({ queryKey: projectListQuery.queryKey, exact: true })
  })
}

/** Saves the fields that only weaving projects have, creating their row on the first edit. */
export const useWeavingAutosave = (projectId: string) => {
  const queryClient = useQueryClient()
  return useAutosave<WeavingChanges>(`${projectSaveKey(projectId)}weaving`, async (changes) => {
    const { data } = await supabase
      .from('weaving_details')
      .upsert({ ...changes, project_id: projectId })
      .select(weavingDetailColumns)
      .single()
      .throwOnError()
    await showSaved(queryClient, projectId, { weaving_details: data })
  })
}
