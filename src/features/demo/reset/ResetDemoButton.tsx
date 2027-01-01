import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { Button } from '../../../components/button/Button'
import { useAutosaveStore } from '../../../services/autosave/useAutosave'
import { supabase } from '../../../services/supabase/client'
import { useIsDemo } from '../../authentication/session/useIsDemo'
import { removeUnusedFilesQuietly } from '../../projects/api/photos/unusedFiles'
import { uploadMissingSamplePhotos } from '../samples/samplePhotos'

/** Puts the sample projects back. Only the shared demo login has this button. */
export const ResetDemoButton = () => {
  const isDemo = useIsDemo()
  const queryClient = useQueryClient()
  const autosaveStore = useAutosaveStore()
  const navigate = useNavigate()

  const resetDemo = async () => {
    // First, so that a project never points to a photo that is not there.
    await uploadMissingSamplePhotos()
    await supabase.rpc('reset_demo').throwOnError()
    // What was edited is gone, so edits that were not saved yet have no place to go.
    autosaveStore.forget('')
    await navigate('/')
    void queryClient.resetQueries()
    removeUnusedFilesQuietly()
  }

  if (!isDemo) return null
  return (
    <Button
      variant="warning"
      busyLabel="Resetting…"
      confirmation={{
        title: 'Reset the demo?',
        message:
          'This deletes every change and upload, also those of other people using the demo right now, and brings back the sample projects.',
        confirmLabel: 'Reset demo',
        failureMessage: 'The demo could not be reset. Check your connection and try again.',
        onConfirm: resetDemo,
      }}
    >
      Reset demo
    </Button>
  )
}
