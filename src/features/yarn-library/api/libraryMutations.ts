import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'
import { YarnOrigin } from '../../../enums/yarnOrigin'
import { supabase } from '../../../services/supabase/client'
import type { CandidateYarn } from '../import/readCandidates'
import type { YarnFields } from '../yarn/yarnFields'
import { type LibraryYarn, libraryQuery } from './libraryQueries'

/** The accepted part of an import. */
export type AcceptedImport = {
  added: CandidateYarn[]
  /** Changed or brought back, each with the id of the yarn it replaces. */
  updated: (CandidateYarn & { id: string })[]
  /** The ids of yarns to delete. */
  removed: string[]
}

/** Reloads the library, and the projects, which show the values of the yarns they use. */
const reloadYarns = (queryClient: QueryClient) => {
  void queryClient.invalidateQueries({ queryKey: ['projects'] })
  return queryClient.invalidateQueries({ queryKey: libraryQuery.queryKey })
}

/** Applies an import. The database makes all of the changes or none of them. */
export const useImportYarns = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (accepted: AcceptedImport) => {
      await supabase.rpc('import_library_yarns', accepted).throwOnError()
    },
    onSuccess: () => reloadYarns(queryClient),
  })
}

/** What someone can enter about a library yarn. */
export type LibraryYarnFields = YarnFields & Pick<LibraryYarn, 'notes'>

export type YarnSave = {
  fields: LibraryYarnFields
  /** For a yarn that this creates. The same one when trying again, so that there is never a second copy. */
  newId: string
  /** The yarn that was edited, or undefined to add one. */
  edited?: LibraryYarn
  /** Keeps an edited custom yarn, and saves the edit as another one. Always so for a catalog yarn. */
  isSavedAsNew: boolean
  /** Whether the projects that use the edited yarn change with it. */
  updatesProjects: boolean
}

/** Adds a custom yarn, or saves an edit. The database function save_library_yarn has the rules for edits. */
export const useSaveYarn = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ fields, newId, edited, isSavedAsNew, updatesProjects }: YarnSave) => {
      if (edited)
        await supabase
          .rpc('save_library_yarn', {
            yarn_id: edited.id,
            fields,
            new_id: newId,
            save_as_new: isSavedAsNew,
            propagate: updatesProjects,
          })
          .throwOnError()
      else
        await supabase
          .from('library_yarns')
          .upsert(
            { ...fields, id: newId, origin: YarnOrigin.custom },
            { onConflict: 'id', ignoreDuplicates: true },
          )
          .throwOnError()
    },
    onSuccess: () => reloadYarns(queryClient),
  })
}

/**
 * Deletes a custom yarn, or hides a catalog one, so that an import can offer it again. Projects keep their
 * copies either way.
 */
export const useDeleteYarn = ({ id, origin }: LibraryYarn) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const table = supabase.from('library_yarns')
      const change =
        origin === YarnOrigin.custom
          ? table.delete()
          : table.update({ hidden_at: new Date().toISOString() })
      await change.eq('id', id).throwOnError()
    },
    onSuccess: () => reloadYarns(queryClient),
  })
}
