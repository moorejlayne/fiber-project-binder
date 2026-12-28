import { RequireSession } from '../features/authentication/RequireSession'
import { SignOutButton } from '../features/authentication/SignOutButton'
import { supabase } from '../services/supabase/client'

export function App() {
  return (
    <RequireSession client={supabase}>
      <main>
        <h1>Fiber Project Binder</h1>
        <p>Plan, track and finish weaving, spinning and dyeing projects.</p>
        <SignOutButton client={supabase} />
      </main>
    </RequireSession>
  )
}
