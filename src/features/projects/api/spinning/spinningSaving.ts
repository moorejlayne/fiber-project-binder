import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  useAutosave,
  useAutosaveStore,
  useUnsavedChanges,
} from '../../../../services/autosave/useAutosave'
import { supabase } from '../../../../services/supabase/client'
import type { TablesUpdate } from '../../../../services/supabase/database.types'
import { updateLoadedData } from '../loadedData'
import { type Project, projectQuery, spinningDetailColumns } from '../projectQueries'
import { projectSaveKey, updateListedProject } from '../projectSaving'
import { compareSortKeys, getNextSortKey } from '../sortKeys'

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
export type SpinningFiber = Project['spinning_fibers'][number]
type FiberChanges = Partial<Pick<SpinningFiber, 'name' | 'weight_oz'>>

const fiberSaveKey = (projectId: string, fiberId: string) =>
  `${projectSaveKey(projectId)}spinningFibers/${fiberId}`

/** Changes the loaded fibers of a project to match what was just saved. */
const useUpdateLoadedFibers = (projectId: string) => {
  const queryClient = useQueryClient()
  return (update: (fibers: SpinningFiber[]) => SpinningFiber[]) =>
    updateLoadedData(
      queryClient,
      projectQuery(projectId).queryKey,
      (project) => project && { ...project, spinning_fibers: update(project.spinning_fibers) },
    )
}

/** The fibers in their order, with their unsaved edits. */
export const useSpinningFibers = ({ id: projectId, spinning_fibers: fibers }: Project) => {
  const changes = useUnsavedChanges<FiberChanges>(
    fibers.map((fiber) => fiberSaveKey(projectId, fiber.id)),
  )
  return fibers.map((fiber, index) => ({ ...fiber, ...changes[index] })).toSorted(compareSortKeys)
}

/** Saves a fiber as it is edited. */
export const useFiberAutosave = (projectId: string, fiberId: string) => {
  const updateLoadedFibers = useUpdateLoadedFibers(projectId)
  return useAutosave<FiberChanges>(fiberSaveKey(projectId, fiberId), async (changes) => {
    await supabase.from('spinning_fibers').update(changes).eq('id', fiberId).throwOnError()
    await updateLoadedFibers((fibers) =>
      fibers.map((fiber) => (fiber.id === fiberId ? { ...fiber, ...changes } : fiber)),
    )
  })
}

/** Adds a blank fiber after the others. onAdded runs just before it appears. */
export const useAddFiber = (projectId: string, onAdded: (fiberId: string) => void) => {
  const updateLoadedFibers = useUpdateLoadedFibers(projectId)
  return useMutation({
    mutationFn: async (fibers: SpinningFiber[]) => {
      const fiber = {
        id: crypto.randomUUID(),
        name: '',
        weight_oz: null,
        sort_key: getNextSortKey(fibers),
      }
      await supabase
        .from('spinning_fibers')
        .insert({ ...fiber, project_id: projectId })
        .throwOnError()
      return fiber
    },
    onSuccess: (fiber) => {
      onAdded(fiber.id)
      return updateLoadedFibers((fibers) => [...fibers, fiber])
    },
  })
}

export const useDeleteFiber = (projectId: string, fiberId: string) => {
  const updateLoadedFibers = useUpdateLoadedFibers(projectId)
  const autosaveStore = useAutosaveStore()
  return useMutation({
    mutationFn: async () => {
      await supabase.from('spinning_fibers').delete().eq('id', fiberId).throwOnError()
    },
    onSuccess: () => {
      autosaveStore.forget(fiberSaveKey(projectId, fiberId))
      return updateLoadedFibers((fibers) => fibers.filter((fiber) => fiber.id !== fiberId))
    },
  })
}
