import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '../../../components/button/Button'
import { StatusMessage } from '../../../components/layout/messages/StatusMessage'
import { Section } from '../../../components/section/Section'
import { useSaveStatus } from '../../../services/autosave/useAutosave'
import { useIsOnline } from '../../../services/connection/useIsOnline'
import { downloadFile } from '../../../services/files/downloadFile'
import { formatCounts } from '../backupFile'

/** The day where the person is, such as 2027-01-31, so that the files sort by date. */
const formatDay = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')

export const MakeBackup = () => {
  const queryClient = useQueryClient()
  const isOnline = useIsOnline()
  const saveStatus = useSaveStatus()
  const hasUnsavedEdits = saveStatus === 'saving' || saveStatus === 'failed'
  const [progress, setProgress] = useState('')
  const { mutate, data, isPending, isError } = useMutation({
    mutationFn: async () => {
      setProgress('')
      // The part that makes PDFs is large, so it is only loaded now.
      const { makeBackupFile } = await import('./makeBackupFile')
      const backup = await makeBackupFile(queryClient, (doneCount, projectCount) =>
        setProgress(` ${doneCount} of ${projectCount} projects`),
      )
      downloadFile(backup.file, `Fiber Project Binder ${formatDay(backup.madeAt)}.zip`)
      return { counts: formatCounts(backup.tables), problems: backup.problems }
    },
  })

  return (
    <Section title="Make a backup">
      <p>
        Saves one .zip file with all your projects, photos, drafts and yarns. It also has a PDF of
        each project, which you can open without this app. Keep it somewhere safe, such as a cloud
        drive.
      </p>
      <Button
        variant="primary"
        isBusy={isPending}
        busyLabel={`Making the backup…${progress}`}
        disabled={!isOnline || hasUnsavedEdits}
        onClick={() => mutate()}
      >
        Make a backup
      </Button>
      {hasUnsavedEdits && (
        <StatusMessage>Your last changes are not saved yet, so a backup has to wait.</StatusMessage>
      )}
      {isError && (
        <StatusMessage isError>
          The backup could not be made. Check your connection and try again.
        </StatusMessage>
      )}
      {data && <StatusMessage>The backup is in your downloads: {data.counts}.</StatusMessage>}
      {data && data.problems.length > 0 && (
        <StatusMessage isError>
          Some things are not in it, but it can still be restored. {data.problems.join(' ')}
        </StatusMessage>
      )}
    </Section>
  )
}
