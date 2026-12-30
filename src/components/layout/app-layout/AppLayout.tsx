import type { ReactNode } from 'react'
import { Link, Outlet, useMatch } from 'react-router'
import { AppFooter } from '../footer/AppFooter'
import { SaveStatus } from '../messages/SaveStatus'
import styles from './AppLayout.module.css'

/** The bar at the top of every page, with the page itself and the version below. */
export const AppLayout = ({ account }: { account: ReactNode }) => {
  // A project's page shows it beside the tabs, which stay in view.
  const showsOwnSaveStatus = useMatch('/projects/:projectId') !== null
  return (
    <div className={styles.layout}>
      <header className={styles.bar}>
        <Link to="/" className={styles.name}>
          Fiber Project Binder
        </Link>
        {!showsOwnSaveStatus && <SaveStatus />}
        {account}
      </header>
      <main className={styles.page}>
        <Outlet />
      </main>
      <AppFooter version={import.meta.env.VITE_APP_VERSION} />
    </div>
  )
}
