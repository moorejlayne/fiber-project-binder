import type { ReactNode, Ref } from 'react'
import styles from './Card.module.css'

/** Lays cards out in as many columns as fit. Its children are Cards, and the tile to add one. */
export const CardGrid = ({ children }: { children: ReactNode }) => (
  <ul className={styles.grid}>{children}</ul>
)

export const Card = ({
  ref,
  isLifted = false,
  actions,
  children,
}: {
  ref?: Ref<HTMLLIElement>
  /** Adds a shadow, while the card is being dragged. */
  isLifted?: boolean
  /** Buttons for the right edge, spread from top to bottom. */
  actions?: ReactNode
  children: ReactNode
}) => (
  <li ref={ref} className={isLifted ? `${styles.card} ${styles.lifted}` : styles.card}>
    <div className={styles.content}>{children}</div>
    {actions && <div className={styles.actions}>{actions}</div>}
  </li>
)

/** The last place in a grid, for the button that adds a card. */
export const CardTile = ({ children }: { children: ReactNode }) => (
  <li className={styles.tile}>{children}</li>
)
