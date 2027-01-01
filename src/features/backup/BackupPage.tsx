import { ButtonLink } from '../../components/button/Button'
import { PageHeader } from '../../components/layout/page-header/PageHeader'
import { StatusMessage } from '../../components/layout/messages/StatusMessage'
import { useIsDemo } from '../authentication/session/useIsDemo'
import { MakeBackup } from './making/MakeBackup'
import { RestoreBackup } from './restoring/RestoreBackup'

/** Goes in the footer. The demo has none, because its visitors would replace each other's projects. */
export const BackupLink = () =>
  useIsDemo() ? null : (
    <ButtonLink variant="tertiary" to="/backup">
      Backup
    </ButtonLink>
  )

/** Saves everything in the account as one file, and puts it back from one. */
export const BackupPage = () => {
  const isDemo = useIsDemo()
  return (
    <>
      <PageHeader title="Backup" showBackLink />
      {isDemo ? (
        <StatusMessage>The demo has no backups.</StatusMessage>
      ) : (
        <>
          <MakeBackup />
          <RestoreBackup />
        </>
      )}
    </>
  )
}
