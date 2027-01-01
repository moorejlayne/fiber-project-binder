import { ButtonLink } from '../../components/button/Button'
import { PageHeader } from '../../components/layout/page-header/PageHeader'
import { Section } from '../../components/section/Section'
import { useIsDemo } from '../authentication/session/useIsDemo'
import { MakeBackup } from './making/MakeBackup'
import { RestoreBackup } from './restoring/RestoreBackup'

/** Goes in the footer. */
export const BackupLink = () => (
  <ButtonLink variant="tertiary" to="/backup">
    Backup &amp; Restore
  </ButtonLink>
)

/** Saves everything in the account as one file, and puts it back from one. */
export const BackupPage = () => (
  <>
    <PageHeader title="Backup &amp; Restore" showBackLink />
    <MakeBackup />
    {/* The database refuses it for the demo too. */}
    {useIsDemo() ? (
      <Section title="Restore a backup">
        <p>
          Restoring is off in the demo, because it would replace the projects of everyone using it.
          “Reset demo” brings the samples back.
        </p>
      </Section>
    ) : (
      <RestoreBackup />
    )}
  </>
)
