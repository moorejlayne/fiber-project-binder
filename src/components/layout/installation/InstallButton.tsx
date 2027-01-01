import { useState } from 'react'
import { useInstallation } from '../../../services/installation/useInstallation'
import { Button } from '../../button/Button'
import { Dialog } from '../../dialog/Dialog'

/** Puts the app on the device, or says how. Shows nothing where that is not possible or already done. */
export const InstallButton = () => {
  const { ask, needsSteps } = useInstallation()
  const [showsSteps, setShowsSteps] = useState(false)

  if (!ask && !needsSteps) return null
  return (
    <>
      <Button variant="tertiary" onClick={ask ? () => void ask() : () => setShowsSteps(true)}>
        Install app
      </Button>
      {showsSteps && (
        <Dialog
          title="Install the app"
          onClose={() => setShowsSteps(false)}
          actions={<Button onClick={() => setShowsSteps(false)}>Close</Button>}
        >
          <ol>
            <li>Open the browser’s Share menu.</li>
            <li>
              Choose “Add to Home Screen”. You may have to scroll down or choose “More” first.
            </li>
            <li>Open the app from the Home Screen, and sign in there once.</li>
          </ol>
          <p>Keep it open for a minute while connected, so that your projects are saved on it.</p>
        </Dialog>
      )}
    </>
  )
}
