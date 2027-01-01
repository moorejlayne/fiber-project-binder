import { useMutation, useQueryClient } from '@tanstack/react-query'
import { generateKeyBetween } from 'fractional-indexing'
import type { ProjectType } from '../../../enums/projectType'
import { useAutosaveStore } from '../../../services/autosave/useAutosave'
import { supabase } from '../../../services/supabase/client'
import { libraryQuery } from '../../yarn-library/api/libraryQueries'
import { removeUnusedFilesQuietly } from './photos/unusedFiles'
import { detailColumns, projectListQuery, projectQuery, reloadProjectList } from './projectQueries'
import { projectSaveKey } from './projectSaving'

/** Today where the person is, as the database stores dates. toISOString would give the date in UTC. */
const todayAsIsoDate = () => {
  const today = new Date()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${today.getFullYear()}-${month}-${day}`
}

/**
 * Creates a blank project. firstSortKey is that of the first project, or null when there is none. The new
 * project goes before it.
 *
 * It has no row of details yet, such as in weaving_details. A project without one has the default details,
 * and the first edit to them creates it, so this stays a single request that cannot half-finish.
 */
export const useCreateProject = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      type,
      firstSortKey,
    }: {
      type: ProjectType
      firstSortKey: string | null
    }) => {
      const { data } = await supabase
        .from('projects')
        .insert({
          id: crypto.randomUUID(),
          type,
          project_date: todayAsIsoDate(),
          sort_key: generateKeyBetween(null, firstSortKey),
        })
        .select(detailColumns)
        .single()
        .throwOnError()
      return data
    },
    onSuccess: (project) => {
      queryClient.setQueryData(projectQuery(project.id).queryKey, project)
      reloadProjectList(queryClient)
    },
  })
}

/**
 * Deletes a project. The database removes everything that belongs to it, and lists its photo files, which
 * are then removed too. onDeleted runs even if the
 * project's page has already closed.
 */
export const useDeleteProject = (projectId: string, onDeleted?: () => void) => {
  const autosaveStore = useAutosaveStore()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      await supabase.from('projects').delete().eq('id', projectId).throwOnError()
    },
    onSuccess: () => {
      removeUnusedFilesQuietly()
      autosaveStore.forget(projectSaveKey(projectId))
      onDeleted?.()
      // Taken out of the list straight away, so it is not shown while the list reloads.
      queryClient.setQueryData(projectListQuery.queryKey, (projects) =>
        projects?.filter((project) => project.id !== projectId),
      )
      reloadProjectList(queryClient)
      // It says how many projects use each yarn.
      void queryClient.invalidateQueries({ queryKey: libraryQuery.queryKey })
      queryClient.removeQueries({ queryKey: projectQuery(projectId).queryKey })
    },
  })
}
