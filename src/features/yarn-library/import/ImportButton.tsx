import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { FileButton } from '../../../components/files/FileButton'
import { libraryQuery } from '../api/libraryQueries'
import { compareCandidates, type YarnChange } from './compareCandidates'
import { ImportReview } from './ImportReview'
import { CandidateFileError, readCandidates } from './readCandidates'

export type ImportResult = { isError: boolean; text: string }

/** Asks for files of yarn colors, and shows what they would change before anything is saved. */
export const ImportButton = ({
  onResult,
}: {
  /** Gets what happened, to show on the page. Null when a new import starts. */
  onResult: (result: ImportResult | null) => void
}) => {
  const queryClient = useQueryClient()
  const [changes, setChanges] = useState<YarnChange[]>()
  const [isReading, setIsReading] = useState(false)

  const review = async (files: File[]) => {
    onResult(null)
    setIsReading(true)
    try {
      const candidates = readCandidates(await Promise.all(files.map((file) => file.text())))
      // Loaded again, because the review is only right for the catalog as it is now.
      const library = await queryClient.fetchQuery({ ...libraryQuery, staleTime: 0 })
      const foundChanges = compareCandidates(candidates, library)
      if (foundChanges.length > 0) setChanges(foundChanges)
      else onResult({ isError: false, text: 'Your catalog already has all of these colors.' })
    } catch (error) {
      const reason =
        error instanceof CandidateFileError ? error.message : 'Your library could not be loaded.'
      onResult({ isError: true, text: `Nothing was imported. ${reason}` })
    }
    setIsReading(false)
  }

  return (
    <>
      <FileButton
        accept=".json,application/json"
        isBusy={isReading}
        busyLabel="Reading…"
        onChoose={(files) => void review(files)}
      >
        Import yarns
      </FileButton>
      {changes && (
        <ImportReview
          changes={changes}
          onClose={() => setChanges(undefined)}
          onImported={(count) => {
            setChanges(undefined)
            onResult({
              isError: false,
              text: `Imported ${count.toLocaleString()} ${count === 1 ? 'change' : 'changes'}.`,
            })
          }}
        />
      )}
    </>
  )
}
