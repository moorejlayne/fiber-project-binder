import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'
import { generateKeyBetween } from 'fractional-indexing'
import { useState } from 'react'
import { CardKind } from '../../../enums/cardKind'
import type { CardSection } from '../../../enums/cardSection'
import { type Card, cardsQuery } from './cardQueries'
import { updateLoadedData } from './loadedData'
import { addImage } from './photos/photoMutations'
import { addWif } from './wifs/wifMutations'

/** The kinds of card that are made from a file. */
export type FileKind = typeof CardKind.image | typeof CardKind.wif

const addByKind: Record<
  FileKind,
  (
    queryClient: QueryClient,
    projectId: string,
    section: CardSection,
    sortKey: string,
    file: File,
  ) => Promise<Card>
> = { [CardKind.image]: addImage, [CardKind.wif]: addWif }

/** Which kind of card a file makes, in a section that may hold only some kinds. */
const getKind = (file: File, kinds: FileKind[]) => {
  const kind = /\.wif$/i.test(file.name) ? CardKind.wif : CardKind.image
  return kinds.includes(kind) ? kind : kinds[0]!
}

const askBeforeClosing = (event: BeforeUnloadEvent) => event.preventDefault()

/**
 * Adds files as cards, one after another, following the card whose sort key it takes. A file that fails
 * does not stop the others. The result lists the names of the ones that failed.
 */
export const useAddFiles = (projectId: string, section: CardSection) => {
  const queryClient = useQueryClient()
  const [progress, setProgress] = useState('')
  const mutation = useMutation({
    mutationFn: async ({
      files,
      kinds,
      lastSortKey,
    }: {
      files: File[]
      /** The kinds that the section holds, or the one that was asked for. */
      kinds: FileKind[]
      lastSortKey: string | null
    }) => {
      const failedNames: string[] = []
      let previousSortKey = lastSortKey
      window.addEventListener('beforeunload', askBeforeClosing)
      try {
        for (const [index, file] of files.entries()) {
          setProgress(files.length === 1 ? 'Adding…' : `Adding ${index + 1} of ${files.length}…`)
          try {
            const card = await addByKind[getKind(file, kinds)](
              queryClient,
              projectId,
              section,
              generateKeyBetween(previousSortKey, null),
              file,
            )
            previousSortKey = card.sort_key
            await updateLoadedData(queryClient, cardsQuery(projectId).queryKey, (cards) => [
              ...cards,
              card,
            ])
          } catch {
            failedNames.push(file.name)
          }
        }
      } finally {
        window.removeEventListener('beforeunload', askBeforeClosing)
      }
      return failedNames
    },
  })
  return { ...mutation, progress, failedNames: mutation.data ?? [] }
}
