import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../../../components/button/Button'
import { FileButton } from '../../../components/files/FileButton'
import { StatusMessage } from '../../../components/layout/messages/StatusMessage'
import { Section } from '../../../components/section/Section'
import { useAutosaveStore } from '../../../services/autosave/useAutosave'
import { removeUnusedFilesQuietly } from '../../projects/api/photos/unusedFiles'
import { formatCounts } from '../backupFile'
import { type Backup, readBackup } from './readBackup'
import { restoreFromBackup } from './restoreFromBackup'

const formatTime = (time: string) =>
  new Date(time).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })

export const RestoreBackup = () => {
  const {
    mutate: read,
    data: backup,
    isPending,
    isError,
  } = useMutation({ mutationFn: readBackup, networkMode: 'always' })

  return (
    <Section title="Restore a backup">
      <p>
        Puts back everything as it was when the backup was made. You first see what is in the file,
        and nothing changes until you confirm.
      </p>
      <FileButton
        accept=".zip,application/zip"
        multiple={false}
        isBusy={isPending}
        busyLabel="Reading…"
        onChoose={([file]) => read(file!)}
      >
        Choose a backup
      </FileButton>
      {isError && (
        <StatusMessage isError>This file is not a backup, or it is damaged.</StatusMessage>
      )}
      {backup && <ChosenBackup backup={backup} />}
    </Section>
  )
}

const ChosenBackup = ({ backup }: { backup: Backup }) => {
  const { madeAt, data, missingPhotoCount } = backup
  const queryClient = useQueryClient()
  const autosaveStore = useAutosaveStore()
  const navigate = useNavigate()
  const [progress, setProgress] = useState('')
  const madeTime = formatTime(madeAt)

  const restore = async () => {
    setProgress('')
    await restoreFromBackup(backup, (doneCount, photoCount) =>
      setProgress(` ${doneCount} of ${photoCount} photo files`),
    )
    // What was edited is gone, so edits that were not saved yet have no place to go.
    autosaveStore.forget('')
    await navigate('/')
    void queryClient.resetQueries()
    removeUnusedFilesQuietly()
  }

  return (
    <>
      <StatusMessage>
        Backup of {madeTime}: {formatCounts(data.tables)}.
      </StatusMessage>
      {missingPhotoCount > 0 && (
        <StatusMessage isError>
          {missingPhotoCount === 1 ? '1 photo is' : `${missingPhotoCount} photos are`} not in this
          file, and will be missing in the app unless it still has them.
        </StatusMessage>
      )}
      <Button
        variant="warning"
        busyLabel={`Restoring…${progress}`}
        confirmation={{
          title: 'Replace everything?',
          message: `This deletes everything in the app now, and puts back the backup of ${madeTime}. What you added or changed since then is lost, so make a backup of it first if you may need it.`,
          confirmLabel: 'Replace everything',
          failureMessage: 'The backup could not be restored. Check your connection and try again.',
          onConfirm: restore,
        }}
      >
        Restore this backup
      </Button>
    </>
  )
}
