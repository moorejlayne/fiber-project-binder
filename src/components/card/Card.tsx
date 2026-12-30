import type { ReactNode } from 'react'
import styles from './Card.module.css'

/** Lays cards out in as many columns as fit. Its children are Cards, and the tile to add one. */
export const CardGrid = ({ children }: { children: ReactNode }) => (
  <ul className={styles.grid}>{children}</ul>
)

export const Card = ({
  actions,
  children,
}: {
  /** Buttons for the top right corner. */
  actions?: ReactNode
  children: ReactNode
}) => (
  <li className={styles.card}>
    <div className={styles.content}>{children}</div>
    {actions}
  </li>
)

/** The last place in a grid, for the button that adds a card. */
export const CardTile = ({ children }: { children: ReactNode }) => (
  <li className={styles.tile}>{children}</li>
)
