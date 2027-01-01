import { Route, Routes } from 'react-router'
import { Button } from '../components/button/Button'
import { AppLayout } from '../components/layout/app-layout/AppLayout'
import { NotFoundPage } from '../components/layout/messages/NotFoundPage'
import { BackupLink, BackupPage } from '../features/backup/BackupPage'
import { ResetDemoButton } from '../features/demo/reset/ResetDemoButton'
import { PdfExportPage } from '../features/projects/pdf-export/PdfExportPage'
import { ProjectDetailPage } from '../features/projects/project-details/ProjectDetailPage'
import { ProjectListPage } from '../features/projects/project-list/ProjectListPage'
import { YarnLibraryPage } from '../features/yarn-library/YarnLibraryPage'
import { supabase } from '../services/supabase/client'

// "local" signs out this browser only, so a phone and a laptop stay independent.
const accountButtons = (
  <>
    <ResetDemoButton />
    {/* Signing in again needs a connection. */}
    <Button changesData onClick={() => void supabase.auth.signOut({ scope: 'local' })}>
      Sign out
    </Button>
  </>
)

export const AppRoutes = () => (
  <Routes>
    <Route element={<AppLayout account={accountButtons} footerLinks={<BackupLink />} />}>
      <Route index element={<ProjectListPage />} />
      <Route path="projects/:projectId" element={<ProjectDetailPage />} />
      <Route path="projects/:projectId/pdf" element={<PdfExportPage />} />
      <Route path="yarn-library" element={<YarnLibraryPage />} />
      <Route path="backup" element={<BackupPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </Routes>
)
