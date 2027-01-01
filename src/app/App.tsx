import { useContext } from 'react'
import { BrowserRouter } from 'react-router'
import { RequireSession } from '../features/authentication/session/RequireSession'
import { SessionContext } from '../features/authentication/session/useIsDemo'
import { supabase } from '../services/supabase/client'
import { AppRoutes } from './AppRoutes'
import { DataProvider } from './DataProvider'

export const App = () => (
  <RequireSession client={supabase}>
    <SignedInApp />
  </RequireSession>
)

const SignedInApp = () => {
  const accountId = useContext(SessionContext)?.user.id
  return (
    // The key starts again with nothing loaded if another account signs in.
    <DataProvider key={accountId} accountId={accountId}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </DataProvider>
  )
}
