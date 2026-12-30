import { type QueryClient, useQueryClient } from '@tanstack/react-query'
import { WeavingKind } from '../../../enums/weavingKind'
import { useAutosave, useAutosaveStore } from '../../../services/autosave/useAutosave'
import { supabase } from '../../../services/supabase/client'
import type { TablesUpdate } from '../../../services/supabase/database.types'
import { updateLoadedData } from './loadedData'
import {
  type ListedProject,
  type Project,
  projectListQuery,
  projectQuery,
  sharedDetailColumns,
  weavingDetailColumns,
} from './projectQueries'
import { getMovedSortKey } from './sortKeys'

export type ProjectChanges = Omit<TablesUpdate<'projects'>, 'id' | 'owner_id'>
export type WeavingChanges = Omit<TablesUpdate<'weaving_details'>, 'project_id' | 'owner_id'>

/** Every key of a project's unsaved edits starts with this, so deleting it can drop them all. */
export const projectSaveKey = (projectId: string) => `projects/${projectId}/`
export const sharedSaveKey = (projectId: string) => `${projectSaveKey(projectId)}shared`
export const weavingSaveKey = (projectId: string) => `${projectSaveKey(projectId)}weaving`

/** Shows what was just saved in the project list, then reloads the list for changes made elsewhere. */
const updateListedProject = async (
  queryClient: QueryClient,
  projectId: string,
  saved: Partial<ListedProject>,
) => {
  await updateLoadedData(queryClient, projectListQuery.queryKey, (projects) =>
    projects.map((project) => (project.id === projectId ? { ...project, ...saved } : project)),
  )
  void queryClient.invalidateQueries({ queryKey: projectListQuery.queryKey, exact: true })
}

const saveProject = async (
  queryClient: QueryClient,
  projectId: string,
  changes: ProjectChanges,
) => {
  const { data } = await supabase
    .from('projects')
    .update(changes)
    .eq('id', projectId)
    .select(sharedDetailColumns)
    .single()
    .throwOnError()
  await updateLoadedData(
    queryClient,
    projectQuery(projectId).queryKey,
    (project) => project && { ...project, ...data },
  )
  await updateListedProject(queryClient, projectId, data)
}

/** Saves the fields that every project has. */
export const useProjectAutosave = (projectId: string) => {
  const queryClient = useQueryClient()
  return useAutosave<ProjectChanges>(sharedSaveKey(projectId), (changes) =>
    saveProject(queryClient, projectId, changes),
  )
}

/** Moves a project to another place among the shown ones, and saves that. */
export const useMoveProject = (allProjects: ListedProject[]) => {
  const queryClient = useQueryClient()
  const autosaveStore = useAutosaveStore()
  return (shownProjects: ListedProject[], oldIndex: number, newIndex: number) => {
    const movedProject = shownProjects[oldIndex]
    if (!movedProject) return
    autosaveStore.change(
      sharedSaveKey(movedProject.id),
      { sort_key: getMovedSortKey(shownProjects, oldIndex, newIndex, allProjects) },
      (changes) => saveProject(queryClient, movedProject.id, changes),
    )
  }
}

export type WeavingDetails = NonNullable<Project['weaving_details']>

/** What a project shows until its first edit creates its row. */
export const defaultWeavingDetails: WeavingDetails = {
  kind: WeavingKind.multiShaft,
  shafts: null,
  tablet_count: null,
  holes_per_tablet: null,
  structure: '',
  width_on_loom_in: null,
  total_ends: null,
  sett_epi: null,
  length_on_loom_in: null,
  picks_per_project: null,
  ppi: null,
  project_count: null,
  fringe_per_project_in: null,
  sampling_in: null,
  loom_waste_in: null,
  length_take_up_pct: null,
  width_take_up_pct: null,
  length_shrinkage_pct: null,
  width_shrinkage_pct: null,
  wet_finishing: '',
  pre_length_in: null,
  pre_width_in: null,
  post_length_in: null,
  post_width_in: null,
}

/** The fields that only weaving projects have, with their unsaved edits. Saves them as they change. */
export const useWeavingDetails = ({ id: projectId, weaving_details: loadedDetails }: Project) => {
  const queryClient = useQueryClient()
  const { changes, change } = useAutosave<WeavingChanges>(
    weavingSaveKey(projectId),
    async (changes) => {
      const { data } = await supabase
        .from('weaving_details')
        .upsert({ ...changes, project_id: projectId })
        .select(weavingDetailColumns)
        .single()
        .throwOnError()
      await updateLoadedData(
        queryClient,
        projectQuery(projectId).queryKey,
        (project) => project && { ...project, weaving_details: data },
      )
      await updateListedProject(queryClient, projectId, { weaving_details: data })
    },
  )
  return { details: { ...defaultWeavingDetails, ...loadedDetails, ...changes }, change }
}
