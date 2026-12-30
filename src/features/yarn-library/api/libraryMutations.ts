import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../../services/supabase/client'
import type { CandidateYarn } from '../import/readCandidates'
import { libraryQuery } from './libraryQueries'

/** The accepted part of an import. */
export type AcceptedImport = {
  added: CandidateYarn[]
  /** Changed or brought back, each with the id of the yarn it replaces. */
  updated: (CandidateYarn & { id: string })[]
  /** The ids of yarns to delete. */
  removed: string[]
}

/** Applies an import. The database makes all of the changes or none of them. */
export const useImportYarns = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (accepted: AcceptedImport) => {
      await supabase.rpc('import_library_yarns', accepted).throwOnError()
    },
    onSuccess: () => {
      // Projects show the changed values of the yarns they use.
      void queryClient.invalidateQueries({ queryKey: ['projects'] })
      return queryClient.invalidateQueries({ queryKey: libraryQuery.queryKey })
    },
  })
}
