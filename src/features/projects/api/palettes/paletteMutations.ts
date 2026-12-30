import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAutosave, useAutosaveStore } from '../../../../services/autosave/useAutosave'
import { supabase } from '../../../../services/supabase/client'
import { updateLoadedData } from '../loadedData'
import { projectSaveKey } from '../projectSaving'
import { getMovedSortKey, getNextSortKey } from '../sortKeys'
import {
  getChoiceArguments,
  reloadYarns,
  updateLoadedYarn,
  type YarnChoice,
} from '../yarns/yarnMutations'
import type { ProjectYarn } from '../yarns/yarnQueries'
import { type Palette, palettesQuery } from './paletteQueries'

export const paletteSaveKey = (projectId: string, paletteId: string) =>
  `${projectSaveKey(projectId)}palettes/${paletteId}`

type PaletteChanges = Partial<Pick<Palette, 'name' | 'sort_key'>>

const savePalette = async (
  queryClient: QueryClient,
  projectId: string,
  paletteId: string,
  changes: PaletteChanges,
) => {
  await supabase.from('palettes').update(changes).eq('id', paletteId).throwOnError()
  await updateLoadedData(queryClient, palettesQuery(projectId).queryKey, (palettes) =>
    palettes.map((palette) => (palette.id === paletteId ? { ...palette, ...changes } : palette)),
  )
}

/** Saves a palette's name as it is edited. */
export const usePaletteAutosave = (projectId: string, paletteId: string) => {
  const queryClient = useQueryClient()
  return useAutosave<PaletteChanges>(paletteSaveKey(projectId, paletteId), (changes) =>
    savePalette(queryClient, projectId, paletteId, changes),
  )
}

/** Moves a palette to another place among the sorted ones, and saves that. */
export const useMovePalette = (projectId: string) => {
  const queryClient = useQueryClient()
  const autosaveStore = useAutosaveStore()
  return (sortedPalettes: Palette[], oldIndex: number, newIndex: number) => {
    const movedPalette = sortedPalettes[oldIndex]
    if (!movedPalette) return
    autosaveStore.change(
      paletteSaveKey(projectId, movedPalette.id),
      { sort_key: getMovedSortKey(sortedPalettes, oldIndex, newIndex) },
      (changes) => savePalette(queryClient, projectId, movedPalette.id, changes),
    )
  }
}

/** Adds an empty palette after the others. onAdded runs just before it appears. */
export const useAddPalette = (projectId: string, onAdded: (paletteId: string) => void) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (palettes: Palette[]) => {
      const palette = { id: crypto.randomUUID(), name: '', sort_key: getNextSortKey(palettes) }
      await supabase
        .from('palettes')
        .insert({ ...palette, project_id: projectId })
        .throwOnError()
      return palette
    },
    onSuccess: (palette) => {
      onAdded(palette.id)
      return updateLoadedData(queryClient, palettesQuery(projectId).queryKey, (palettes) => [
        ...palettes,
        palette,
      ])
    },
  })
}

/** Deletes a palette. The database also deletes its colors that are then in no list of the project. */
export const useDeletePalette = (projectId: string, paletteId: string) => {
  const queryClient = useQueryClient()
  const autosaveStore = useAutosaveStore()
  return useMutation({
    mutationFn: async () => {
      await supabase.from('palettes').delete().eq('id', paletteId).throwOnError()
    },
    onSuccess: async () => {
      autosaveStore.forget(paletteSaveKey(projectId, paletteId))
      await updateLoadedData(queryClient, palettesQuery(projectId).queryKey, (palettes) =>
        palettes.filter((palette) => palette.id !== paletteId),
      )
      void reloadYarns(queryClient, projectId)
    },
  })
}

/** Adds a color to the end of a palette. A library yarn that the project already has is used again. */
export const useAddSwatch = (projectId: string, paletteId: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      choice,
      newId,
      swatches,
    }: {
      choice: YarnChoice
      /** The same one when trying again, so that there is never a second copy. */
      newId: string
      /** Those already in the palette. */
      swatches: { id: string; sort_key: string }[]
    }) => {
      await supabase
        .rpc('add_palette_swatch', {
          new_id: newId,
          to_palette_id: paletteId,
          swatch_sort_key: getNextSortKey(swatches),
          ...getChoiceArguments(choice),
        })
        .throwOnError()
    },
    onSuccess: () => reloadYarns(queryClient, projectId),
  })
}

/** Takes a color out of a palette. The database deletes a project yarn that is then in no list. */
export const useRemoveSwatch = (projectId: string, paletteId: string, yarn: ProjectYarn) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      await supabase
        .from('palette_swatches')
        .delete()
        .eq('palette_id', paletteId)
        .eq('project_yarn_id', yarn.id)
        .throwOnError()
    },
    onSuccess: async () => {
      await updateLoadedYarn(queryClient, projectId, yarn.id, ({ swatches }) => ({
        swatches: swatches.filter(({ palette_id }) => palette_id !== paletteId),
      }))
      void reloadYarns(queryClient, projectId)
    },
  })
}
