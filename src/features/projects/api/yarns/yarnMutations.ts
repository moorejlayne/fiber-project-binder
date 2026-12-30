import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'
import { generateKeyBetween } from 'fractional-indexing'
import { useAutosave, useAutosaveStore } from '../../../../services/autosave/useAutosave'
import { supabase } from '../../../../services/supabase/client'
import { libraryQuery } from '../../../yarn-library/api/libraryQueries'
import type { YarnFields } from '../../../yarn-library/yarn/yarnFields'
import { updateLoadedData } from '../loadedData'
import { projectSaveKey } from '../projectSaving'
import { getMovedSortKey } from '../sortKeys'
import { type ProjectYarn, projectYarnsQuery } from './yarnQueries'

const yarnSaveKey = (projectId: string, yarnId: string) =>
  `${projectSaveKey(projectId)}yarns/${yarnId}/fields`
/** Its place in Yarn Options, which is another table, so it saves separately. */
export const optionSaveKey = (projectId: string, yarnId: string) =>
  `${projectSaveKey(projectId)}yarns/${yarnId}/option`

/** The library says how many projects use each yarn. */
const reloadLibrary = (queryClient: QueryClient) =>
  void queryClient.invalidateQueries({ queryKey: libraryQuery.queryKey })

/** A library yarn, or the fields of a custom color. */
export type YarnChoice = { libraryYarnId: string } | { customFields: YarnFields }

/** Adds a yarn to the end of Yarn Options. The database reuses a library yarn that the project already has. */
export const useAddYarnOption = (projectId: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      choice,
      newId,
      lastSortKey,
    }: {
      choice: YarnChoice
      /** The same one when trying again, so that there is never a second copy. */
      newId: string
      lastSortKey: string | null
    }) => {
      await supabase
        .rpc('add_yarn_option', {
          new_id: newId,
          to_project_id: projectId,
          option_sort_key: generateKeyBetween(lastSortKey, null),
          ...('libraryYarnId' in choice
            ? { from_library_yarn_id: choice.libraryYarnId }
            : { custom_fields: choice.customFields }),
        })
        .throwOnError()
    },
    onSuccess: () => {
      reloadLibrary(queryClient)
      return queryClient.invalidateQueries({ queryKey: projectYarnsQuery(projectId).queryKey })
    },
  })
}

/** Copies a project yarn to the custom yarns of the library, and links it to that copy. */
export const useAddToLibrary = (projectId: string, yarnId: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    /** newId is the same one when trying again, so that there is never a second copy. */
    mutationFn: async ({ fields, newId }: { fields: YarnFields; newId: string }) => {
      await supabase
        .rpc('add_project_yarn_to_library', {
          from_project_yarn_id: yarnId,
          new_id: newId,
          fields,
        })
        .throwOnError()
    },
    onSuccess: async (_result, { fields, newId }) => {
      reloadLibrary(queryClient)
      await updateLoadedData(queryClient, projectYarnsQuery(projectId).queryKey, (yarns) =>
        yarns.map((yarn) =>
          yarn.id === yarnId ? { ...yarn, library_yarn_id: newId, library_yarn: fields } : yarn,
        ),
      )
    },
  })
}

/** Saves a project yarn as it is edited. */
export const useYarnAutosave = (projectId: string, yarnId: string) => {
  const queryClient = useQueryClient()
  return useAutosave<YarnFields & Pick<ProjectYarn, 'in_stash'>>(
    yarnSaveKey(projectId, yarnId),
    async (changes) => {
      await supabase.from('project_yarns').update(changes).eq('id', yarnId).throwOnError()
      await updateLoadedData(queryClient, projectYarnsQuery(projectId).queryKey, (yarns) =>
        yarns.map((yarn) => (yarn.id === yarnId ? { ...yarn, ...changes } : yarn)),
      )
    },
  )
}

/** Moves a yarn to another place among the sorted Yarn Options, and saves that. */
export const useMoveYarnOption = (projectId: string) => {
  const queryClient = useQueryClient()
  const autosaveStore = useAutosaveStore()
  return (
    sortedOptions: { id: string; sort_key: string }[],
    oldIndex: number,
    newIndex: number,
  ) => {
    const yarnId = sortedOptions[oldIndex]?.id
    if (!yarnId) return
    const option = { sort_key: getMovedSortKey(sortedOptions, oldIndex, newIndex) }
    autosaveStore.change(optionSaveKey(projectId, yarnId), option, async (changes) => {
      const saved = changes as typeof option
      await supabase.from('yarn_options').update(saved).eq('project_yarn_id', yarnId).throwOnError()
      await updateLoadedData(queryClient, projectYarnsQuery(projectId).queryKey, (yarns) =>
        yarns.map((yarn) => (yarn.id === yarnId ? { ...yarn, option: saved } : yarn)),
      )
    })
  }
}

/** Takes a yarn out of Yarn Options. The database deletes a project yarn that is then in no list. */
export const useRemoveYarnOption = (projectId: string, yarnId: string) => {
  const queryClient = useQueryClient()
  const autosaveStore = useAutosaveStore()
  return useMutation({
    mutationFn: async () => {
      await supabase.from('yarn_options').delete().eq('project_yarn_id', yarnId).throwOnError()
    },
    onSuccess: async () => {
      autosaveStore.forget(optionSaveKey(projectId, yarnId))
      autosaveStore.forget(yarnSaveKey(projectId, yarnId))
      reloadLibrary(queryClient)
      await updateLoadedData(queryClient, projectYarnsQuery(projectId).queryKey, (yarns) =>
        yarns.filter((yarn) => yarn.id !== yarnId),
      )
    },
  })
}
