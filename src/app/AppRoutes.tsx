import { Route, Routes } from 'react-router'
import { Button } from '../components/button/Button'
import { AppLayout } from '../components/layout/app-layout/AppLayout'
import { NotFoundPage } from '../components/layout/messages/NotFoundPage'
import { ProjectDetailPage } from '../features/projects/project-details/ProjectDetailPage'
import { ProjectListPage } from '../features/projects/project-list/ProjectListPage'
import { YarnLibraryPage } from '../features/yarn-library/YarnLibraryPage'
import { supabase } from '../services/supabase/client'

// "local" signs out this browser only, so a phone and a laptop stay independent.
const signOutButton = (
  <Button onClick={() => void supabase.auth.signOut({ scope: 'local' })}>Sign out</Button>
)

export const AppRoutes = () => (
  <Routes>
    <Route element={<AppLayout account={signOutButton} />}>
      <Route index element={<ProjectListPage />} />
      <Route path="projects/:projectId" element={<ProjectDetailPage />} />
      <Route path="yarn-library" element={<YarnLibraryPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </Routes>
)
