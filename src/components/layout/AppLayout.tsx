import type { ReactNode } from 'react'
import { Link, Outlet } from 'react-router'
import styles from './AppLayout.module.css'

/** The bar at the top of every page, with the page itself below. */
export const AppLayout = ({ account }: { account: ReactNode }) => (
  <>
    <header className={styles.bar}>
      <Link to="/" className={styles.name}>
        Fiber Project Binder
      </Link>
      {account}
    </header>
    <main className={styles.page}>
      <Outlet />
    </main>
  </>
)
