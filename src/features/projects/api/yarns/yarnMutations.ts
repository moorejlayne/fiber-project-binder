import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAutosave, useAutosaveStore } from '../../../../services/autosave/useAutosave'
import { supabase } from '../../../../services/supabase/client'
import { libraryQuery } from '../../../yarn-library/api/libraryQueries'
import type { YarnFields } from '../../../yarn-library/yarn/yarnFields'
import { updateLoadedData } from '../loadedData'
import { projectSaveKey } from '../projectSaving'
import { getMovedSortKey, getNextSortKey } from '../sortKeys'
import { type FinalDesignEntry, type ProjectYarn, projectYarnsQuery, YarnList } from './yarnQueries'

const yarnSaveKey = (projectId: string, yarnId: string) =>
  `${projectSaveKey(projectId)}yarns/${yarnId}/fields`
/** A yarn's place in a list is in another table than the yarn, so it saves separately. */
export const listSaveKey = (projectId: string, yarnId: string, list: YarnList) =>
  `${projectSaveKey(projectId)}yarns/${yarnId}/${list}`

/** The library says how many projects use each yarn. */
const reloadLibrary = (queryClient: QueryClient) =>
  void queryClient.invalidateQueries({ queryKey: libraryQuery.queryKey })

/** For changes that the database makes itself, such as reusing or deleting a yarn. */
export const reloadYarns = (queryClient: QueryClient, projectId: string) => {
  reloadLibrary(queryClient)
  return queryClient.invalidateQueries({ queryKey: projectYarnsQuery(projectId).queryKey })
}

/** Shows what was just saved about one yarn. */
export const updateLoadedYarn = (
  queryClient: QueryClient,
  projectId: string,
  yarnId: string,
  update: (yarn: ProjectYarn) => Partial<ProjectYarn>,
) =>
  updateLoadedData(queryClient, projectYarnsQuery(projectId).queryKey, (yarns) =>
    yarns.map((yarn) => (yarn.id === yarnId ? { ...yarn, ...update(yarn) } : yarn)),
  )

/** The yarns in a list, with their places in it. */
export const listYarns = (yarns: ProjectYarn[], list: YarnList) =>
  yarns.flatMap((yarn) => (yarn[list] ? [{ ...yarn, sort_key: yarn[list].sort_key }] : []))

/** A library yarn, or the fields of a custom color. */
export type YarnChoice = { libraryYarnId: string } | { customFields: YarnFields }

/** A choice, as the database functions take it. */
export const getChoiceArguments = (choice: YarnChoice) =>
  'libraryYarnId' in choice
    ? { from_library_yarn_id: choice.libraryYarnId }
    : { custom_fields: choice.customFields }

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
        option_sort_key: getNextSortKey(listYarns(yarns, YarnList.option)),
        ...getChoiceArguments(choice),
      }
      await (
        list === YarnList.option
          ? supabase.rpc('add_yarn_option', option)
          : supabase.rpc('add_final_design_yarn', {
              ...option,
              final_sort_key: getNextSortKey(listYarns(yarns, list)),
            })
      ).throwOnError()
    },
    onSuccess: () => reloadYarns(queryClient, projectId),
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
export const useRemoveYarnOption = (projectId: string, { id: yarnId, swatches }: ProjectYarn) => {
  const queryClient = useQueryClient()
  const autosaveStore = useAutosaveStore()
  return useMutation({
    mutationFn: async () => {
      await supabase.from('yarn_options').delete().eq('project_yarn_id', yarnId).throwOnError()
    },
    onSuccess: async () => {
      autosaveStore.forget(listSaveKey(projectId, yarnId, YarnList.option))
      if (swatches.length === 0) autosaveStore.forget(yarnSaveKey(projectId, yarnId))
      reloadLibrary(queryClient)
      await updateLoadedYarn(queryClient, projectId, yarnId, () => ({ option: null }))
    },
  })
}

/** Puts a yarn in the Final Design, and in Yarn Options if it is not there yet, or takes it out again. */
export const useFinalDesignChoice = (projectId: string, { id: yarnId, option }: ProjectYarn) => {
  const queryClient = useQueryClient()
  const autosaveStore = useAutosaveStore()
  const add = useMutation({
    mutationFn: async () => {
      const yarns = queryClient.getQueryData(projectYarnsQuery(projectId).queryKey) ?? []
      const newOption = option ?? { sort_key: getNextSortKey(listYarns(yarns, YarnList.option)) }
      // First, because the database refuses a yarn in the Final Design that is not in Yarn Options.
      if (!option)
        await supabase
          .from('yarn_options')
          .upsert({ project_yarn_id: yarnId, ...newOption })
          .throwOnError()
      const { data } = await supabase
        .from('final_design_yarns')
        .upsert({
          project_yarn_id: yarnId,
          sort_key: getNextSortKey(listYarns(yarns, YarnList.finalDesign)),
        })
        .select('sort_key, yardage_role, ends, picks')
        .single()
        .throwOnError()
      return { option: newOption, final_design: data }
    },
    onSuccess: (added) => updateLoadedYarn(queryClient, projectId, yarnId, () => added),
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
      await updateLoadedYarn(queryClient, projectId, yarnId, () => ({ final_design: null }))
    },
  })
  return { add, remove }
}
