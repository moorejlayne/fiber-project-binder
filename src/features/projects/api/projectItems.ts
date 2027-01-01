import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import {
  useAutosave,
  useAutosaveStore,
  useUnsavedChanges,
} from '../../../services/autosave/useAutosave'
import { supabase } from '../../../services/supabase/client'
import type { TablesInsert } from '../../../services/supabase/database.types'
import { updateLoadedData } from './loadedData'
import { type Project, projectQuery } from './projectQueries'
import { projectSaveKey } from './projectSaving'
import { compareSortKeys, getMovedSortKey, getNextSortKey } from './sortKeys'

/** The tables of things that a project has several of, and that load with it. */
export type ItemTable = 'spinning_fibers' | 'dyes' | 'dyeing_steps'
export type ProjectItem<Table extends ItemTable> = Project[Table][number]
type ItemChanges<Table extends ItemTable> = Partial<Omit<ProjectItem<Table>, 'id'>>

/** The client needs the name of one table for its types. Only what these tables share is used here. */
const fromTable = (table: ItemTable) => supabase.from(table as 'dyes')

const itemSaveKey = (projectId: string, table: ItemTable, itemId: string) =>
  `${projectSaveKey(projectId)}${table}/${itemId}`

/** Changes the loaded items of a project to match what was just saved. */
const useUpdateLoadedItems = <Table extends ItemTable>(projectId: string, table: Table) => {
  const queryClient = useQueryClient()
  return (update: (items: ProjectItem<Table>[]) => ProjectItem<Table>[]) =>
    updateLoadedData(
      queryClient,
      projectQuery(projectId).queryKey,
      (project) => project && { ...project, [table]: update(project[table]) },
    )
}

const useSaveItem = <Table extends ItemTable>(projectId: string, table: Table) => {
  const updateLoadedItems = useUpdateLoadedItems(projectId, table)
  return async (itemId: string, changes: ItemChanges<Table>) => {
    await fromTable(table)
      .update(changes as object)
      .eq('id', itemId)
      .throwOnError()
    await updateLoadedItems((items) =>
      items.map((item) => (item.id === itemId ? { ...item, ...changes } : item)),
    )
  }
}

/** The items in their order, with their unsaved edits and moves. */
export const useProjectItems = <Table extends ItemTable>(
  project: Project,
  table: Table,
): ProjectItem<Table>[] => {
  const items: ProjectItem<Table>[] = project[table]
  const changes = useUnsavedChanges<ProjectItem<Table>>(
    items.map(({ id }) => itemSaveKey(project.id, table, id)),
  )
  return useMemo(
    () => items.map((item, index) => ({ ...item, ...changes[index] })).toSorted(compareSortKeys),
    [items, changes],
  )
}

/** Saves an item as it is edited. */
export const useItemAutosave = <Table extends ItemTable>(
  projectId: string,
  table: Table,
  itemId: string,
) => {
  const saveItem = useSaveItem(projectId, table)
  return useAutosave<ItemChanges<Table>>(itemSaveKey(projectId, table, itemId), (changes) =>
    saveItem(itemId, changes as ItemChanges<Table>),
  )
}

/** Moves an item to another place among the sorted ones, and saves that. */
export const useMoveItem = <Table extends ItemTable>(projectId: string, table: Table) => {
  const autosaveStore = useAutosaveStore()
  const saveItem = useSaveItem(projectId, table)
  return (sortedItems: ProjectItem<Table>[], oldIndex: number, newIndex: number) => {
    const movedItem = sortedItems[oldIndex]
    if (!movedItem) return
    autosaveStore.change(
      itemSaveKey(projectId, table, movedItem.id),
      { sort_key: getMovedSortKey(sortedItems, oldIndex, newIndex) },
      (changes) => saveItem(movedItem.id, changes as ItemChanges<Table>),
    )
  }
}

/** Adds a blank item after the others. onAdded runs just before it appears. */
export const useAddItem = <Table extends ItemTable>(
  projectId: string,
  table: Table,
  blankItem: Omit<ProjectItem<Table>, 'id' | 'sort_key'>,
  onAdded: (itemId: string) => void,
) => {
  const updateLoadedItems = useUpdateLoadedItems(projectId, table)
  return useMutation({
    mutationFn: async (items: ProjectItem<Table>[]) => {
      const item = { ...blankItem, id: crypto.randomUUID(), sort_key: getNextSortKey(items) }
      await fromTable(table)
        .insert({ ...item, project_id: projectId } as object as TablesInsert<'dyes'>)
        .throwOnError()
      return item as ProjectItem<Table>
    },
    onSuccess: (item) => {
      onAdded(item.id)
      return updateLoadedItems((items) => [...items, item])
    },
  })
}

export const useDeleteItem = (projectId: string, table: ItemTable, itemId: string) => {
  const updateLoadedItems = useUpdateLoadedItems(projectId, table)
  const autosaveStore = useAutosaveStore()
  return useMutation({
    mutationFn: async () => {
      await fromTable(table).delete().eq('id', itemId).throwOnError()
    },
    onSuccess: () => {
      autosaveStore.forget(itemSaveKey(projectId, table, itemId))
      return updateLoadedItems((items) => items.filter((item) => item.id !== itemId))
    },
  })
}
