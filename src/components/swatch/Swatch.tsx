import styles from './Swatch.module.css'

/** A small square of a color, given as #RRGGBB. Its name belongs in text beside it. */
export const Swatch = ({ hex }: { hex: string }) => (
  <span className={styles.swatch} style={{ background: hex }} aria-hidden="true" />
)
