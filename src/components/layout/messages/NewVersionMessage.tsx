import { useNewVersion } from '../../../services/updates/useNewVersion'
import { Button } from '../../button/Button'
import { StatusMessage } from './StatusMessage'

/** Offers a new version of the app. It waits for an answer, because loading it would interrupt typing. */
export const NewVersionMessage = () => {
  const switchVersion = useNewVersion()
  if (!switchVersion) return null
  return (
    <StatusMessage>
      A new version of the app is ready.{' '}
      <Button variant="tertiary" onClick={switchVersion}>
        Reload
      </Button>
    </StatusMessage>
  )
}
