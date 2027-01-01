import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '../../components/button/Button'
import { CardGrid, CardTile } from '../../components/card/Card'
import { PageHeader } from '../../components/layout/page-header/PageHeader'
import { LoadingMessage } from '../../components/layout/messages/LoadingMessage'
import { StatusMessage } from '../../components/layout/messages/StatusMessage'
import { libraryQuery } from './api/libraryQueries'
import { LibraryYarnCard } from './catalog/LibraryYarnCard'
import { YarnSections } from './catalog/YarnSections'
import { YarnDialog } from './editing/YarnDialog'
import { ImportButton, type ImportResult } from './import/ImportButton'

export const YarnLibraryPage = () => {
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  return (
    <>
      <PageHeader title="Yarn library" showBackLink>
        <ImportButton onResult={setImportResult} />
      </PageHeader>
      {importResult && (
        <StatusMessage isError={importResult.isError}>{importResult.text}</StatusMessage>
      )}
      <LibraryContent />
    </>
  )
}

const LibraryContent = () => {
  const { data: yarns, isLoadingError } = useQuery(libraryQuery)

  if (isLoadingError) return <StatusMessage isError>Your yarns could not be loaded.</StatusMessage>
  if (!yarns) return <LoadingMessage />

  return (
    <YarnSections
      yarns={yarns}
      renderYarn={(yarn, isLineShown) => <LibraryYarnCard yarn={yarn} isLineShown={isLineShown} />}
      addCustomYarn={<AddCustomYarn />}
    />
  )
}

const AddCustomYarn = () => {
  const [isAdding, setIsAdding] = useState(false)
  return (
    <CardGrid isCompact>
      <CardTile>
        <Button variant="tile" onClick={() => setIsAdding(true)}>
          + Add custom yarn
        </Button>
      </CardTile>
      {isAdding && <YarnDialog onClose={() => setIsAdding(false)} />}
    </CardGrid>
  )
}
