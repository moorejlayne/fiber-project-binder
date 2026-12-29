import styles from './AppFooter.module.css'

/** The version is set by CI when it builds the published app, so other builds have none. */
export const AppFooter = ({ version }: { version: string | undefined }) => (
  <footer className={styles.footer}>
    {version ? `Version ${version}` : 'Development version'}
  </footer>
)
