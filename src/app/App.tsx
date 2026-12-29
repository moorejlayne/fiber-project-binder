import { BrowserRouter } from 'react-router'
import { RequireSession } from '../features/authentication/session/RequireSession'
import { supabase } from '../services/supabase/client'
import { AppRoutes } from './AppRoutes'
import { DataProvider } from './DataProvider'

export const App = () => (
  <RequireSession client={supabase}>
    <DataProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </DataProvider>
  </RequireSession>
)
