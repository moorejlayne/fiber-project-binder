import { Route, Routes } from 'react-router'
import { AppLayout } from '../components/layout/AppLayout'
import { NotFoundPage } from '../components/layout/NotFoundPage'
import { SignOutButton } from '../features/authentication/SignOutButton'
import { ProjectDetailPage } from '../features/projects/ProjectDetailPage'
import { ProjectListPage } from '../features/projects/ProjectListPage'
import { YarnLibraryPage } from '../features/yarn-library/YarnLibraryPage'
import { supabase } from '../services/supabase/client'

export const AppRoutes = () => (
  <Routes>
    <Route element={<AppLayout account={<SignOutButton client={supabase} />} />}>
      <Route index element={<ProjectListPage />} />
      <Route path="projects/:projectId" element={<ProjectDetailPage />} />
      <Route path="yarn-library" element={<YarnLibraryPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </Routes>
)
