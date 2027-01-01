import type { ReactNode } from 'react'
import { Link, Outlet } from 'react-router'
import { AppFooter } from '../footer/AppFooter'
import { InstallButton } from '../installation/InstallButton'
import { NewVersionMessage } from '../messages/NewVersionMessage'
import { SaveStatus } from '../messages/SaveStatus'
import styles from './AppLayout.module.css'

/** The bar at the top of every page, with the page itself and the version below. */
export const AppLayout = ({
  account,
  footerLinks,
}: {
  account: ReactNode
  /** Links to pages that are rarely needed. */
  footerLinks?: ReactNode
}) => (
  <div className={styles.layout}>
    <header className={styles.bar}>
      <Link to="/" className={styles.name}>
        Fiber Project Binder
      </Link>
      <div className={styles.saveStatus}>
        <SaveStatus />
      </div>
      <div className={styles.account}>{account}</div>
    </header>
    <main className={styles.page}>
      <NewVersionMessage />
      <Outlet />
    </main>
    <AppFooter version={import.meta.env.VITE_APP_VERSION}>
      <InstallButton />
      {footerLinks}
    </AppFooter>
  </div>
)
