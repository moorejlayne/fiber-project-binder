import styles from './AppLayout.module.css'

/** Shown before the app knows which page to open. The text is where the app's name appears next. */
export const AppLoading = () => (
  <div className={styles.layout}>
    <div className={styles.bar}>
      <span role="status" className={styles.name}>
        Loading…
      </span>
    </div>
  </div>
)
