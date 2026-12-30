import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'
import { generateKeyBetween } from 'fractional-indexing'
import { useAutosave, useAutosaveStore } from '../../../../services/autosave/useAutosave'
import { supabase } from '../../../../services/supabase/client'
import { libraryQuery } from '../../../yarn-library/api/libraryQueries'
import type { YarnFields } from '../../../yarn-library/yarn/yarnFields'
import { updateLoadedData } from '../loadedData'
import { projectSaveKey } from '../projectSaving'
import { compareSortKeys, getMovedSortKey } from '../sortKeys'
import { type FinalDesignEntry, type ProjectYarn, projectYarnsQuery, YarnList } from './yarnQueries'

const yarnSaveKey = (projectId: string, yarnId: string) =>
  `${projectSaveKey(projectId)}yarns/${yarnId}/fields`
/** A yarn's place in a list is in another table than the yarn, so it saves separately. */
export const listSaveKey = (projectId: string, yarnId: string, list: YarnList) =>
  `${projectSaveKey(projectId)}yarns/${yarnId}/${list}`

/** The library says how many projects use each yarn. */
const reloadLibrary = (queryClient: QueryClient) =>
  void queryClient.invalidateQueries({ queryKey: libraryQuery.queryKey })

/** Shows what was just saved about one yarn. */
const updateLoadedYarn = (
  queryClient: QueryClient,
  projectId: string,
  yarnId: string,
  update: (yarn: ProjectYarn) => Partial<ProjectYarn>,
) =>
  updateLoadedData(queryClient, projectYarnsQuery(projectId).queryKey, (yarns) =>
    yarns.map((yarn) => (yarn.id === yarnId ? { ...yarn, ...update(yarn) } : yarn)),
  )

/** The sort key for a yarn added at the end of a list. */
const getNextSortKey = (yarns: ProjectYarn[], list: YarnList) => {
  const lastEntry = yarns
    .flatMap((yarn) => (yarn[list] ? [{ id: yarn.id, sort_key: yarn[list].sort_key }] : []))
    .sort(compareSortKeys)
    .at(-1)
  return generateKeyBetween(lastEntry?.sort_key ?? null, null)
}

/** A library yarn, or the fields of a custom color. */
export type YarnChoice = { libraryYarnId: string } | { customFields: YarnFields }

/**
 * Adds a yarn to the end of a list. One for the Final Design is added to Yarn Options too. The database
 * reuses a library yarn that the project already has.
 */
export const useAddYarn = (projectId: string, list: YarnList) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      choice,
      newId,
      yarns,
    }: {
      choice: YarnChoice
      /** The same one when trying again, so that there is never a second copy. */
      newId: string
      /** All the yarns of the project. */
      yarns: ProjectYarn[]
    }) => {
      const option = {
        new_id: newId,
        to_project_id: projectId,
        option_sort_key: getNextSortKey(yarns, YarnList.option),
        ...('libraryYarnId' in choice
          ? { from_library_yarn_id: choice.libraryYarnId }
          : { custom_fields: choice.customFields }),
      }
      await (
        list === YarnList.option
          ? supabase.rpc('add_yarn_option', option)
          : supabase.rpc('add_final_design_yarn', {
              ...option,
              final_sort_key: getNextSortKey(yarns, list),
            })
      ).throwOnError()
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
      await updateLoadedYarn(queryClient, projectId, yarnId, () => ({
        library_yarn_id: newId,
        library_yarn: fields,
      }))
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
      await updateLoadedYarn(queryClient, projectId, yarnId, () => changes)
    },
  )
}

const saveOption = async (
  queryClient: QueryClient,
  projectId: string,
  yarnId: string,
  changes: { sort_key: string },
) => {
  await supabase.from('yarn_options').update(changes).eq('project_yarn_id', yarnId).throwOnError()
  await updateLoadedYarn(queryClient, projectId, yarnId, () => ({ option: changes }))
}

const saveFinalDesign = async (
  queryClient: QueryClient,
  projectId: string,
  yarnId: string,
  changes: Partial<FinalDesignEntry>,
) => {
  await supabase
    .from('final_design_yarns')
    .update(changes)
    .eq('project_yarn_id', yarnId)
    .throwOnError()
  await updateLoadedYarn(queryClient, projectId, yarnId, ({ final_design }) => ({
    final_design: final_design && { ...final_design, ...changes },
  }))
}

/** Saves how the Final Design uses a yarn, as it is edited. */
export const useFinalDesignAutosave = (projectId: string, yarnId: string) => {
  const queryClient = useQueryClient()
  return useAutosave<FinalDesignEntry>(
    listSaveKey(projectId, yarnId, YarnList.finalDesign),
    (changes) => saveFinalDesign(queryClient, projectId, yarnId, changes),
  )
}

/** Moves a yarn to another place in a sorted list, and saves that. */
export const useMoveYarn = (projectId: string, list: YarnList) => {
  const queryClient = useQueryClient()
  const autosaveStore = useAutosaveStore()
  const save = list === YarnList.option ? saveOption : saveFinalDesign
  return (sortedYarns: { id: string; sort_key: string }[], oldIndex: number, newIndex: number) => {
    const yarnId = sortedYarns[oldIndex]?.id
    if (!yarnId) return
    autosaveStore.change(
      listSaveKey(projectId, yarnId, list),
      { sort_key: getMovedSortKey(sortedYarns, oldIndex, newIndex) },
      (changes) => save(queryClient, projectId, yarnId, changes as { sort_key: string }),
    )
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
      autosaveStore.forget(listSaveKey(projectId, yarnId, YarnList.option))
      autosaveStore.forget(yarnSaveKey(projectId, yarnId))
      reloadLibrary(queryClient)
      await updateLoadedYarn(queryClient, projectId, yarnId, () => ({ option: null }))
    },
  })
}

/** Puts a yarn of Yarn Options in the Final Design too, or takes it out of there. */
export const useFinalDesignChoice = (projectId: string, yarnId: string) => {
  const queryClient = useQueryClient()
  const autosaveStore = useAutosaveStore()
  const showEntry = (final_design: FinalDesignEntry | null) =>
    updateLoadedYarn(queryClient, projectId, yarnId, () => ({ final_design }))

  const add = useMutation({
    mutationFn: async () => {
      const yarns = queryClient.getQueryData(projectYarnsQuery(projectId).queryKey) ?? []
      const { data } = await supabase
        .from('final_design_yarns')
        .upsert({
          project_yarn_id: yarnId,
          sort_key: getNextSortKey(yarns, YarnList.finalDesign),
        })
        .select('sort_key, yardage_role, ends, picks')
        .single()
        .throwOnError()
      return data
    },
    onSuccess: showEntry,
  })
  const remove = useMutation({
    mutationFn: async () => {
      await supabase
        .from('final_design_yarns')
        .delete()
        .eq('project_yarn_id', yarnId)
        .throwOnError()
    },
    onSuccess: async () => {
      autosaveStore.forget(listSaveKey(projectId, yarnId, YarnList.finalDesign))
      await showEntry(null)
    },
  })
  return { add, remove }
}
