import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { PageHeader } from '../../components/layout/page-header/PageHeader'
import { StatusMessage } from '../../components/layout/messages/StatusMessage'
import { YarnOrigin } from '../../enums/yarnOrigin'
import { libraryQuery } from './api/libraryQueries'
import { YarnCatalog } from './catalog/YarnCatalog'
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
  if (!yarns) return <StatusMessage>Loading…</StatusMessage>

  const catalog = yarns.filter((yarn) => yarn.origin === YarnOrigin.default && !yarn.hidden_at)
  if (catalog.length === 0)
    return <StatusMessage>No yarns yet. Import a file of yarn colors to start.</StatusMessage>
  return <YarnCatalog yarns={catalog} />
}
