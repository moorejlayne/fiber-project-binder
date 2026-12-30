import type { CSSProperties, ReactNode } from 'react'
import styles from './PictureFrame.module.css'

/**
 * Holds a picture, or a message while there is none. It fills the width of its card, cropped to the same
 * shape as the others, unless it has a size. It has its shape before the picture loads.
 */
export const PictureFrame = ({
  size,
  children,
}: {
  /** The picture's own size in pixels. Shows all of it, as large as fits in the window. */
  size?: { width: number; height: number }
  children: ReactNode
}) => (
  <span
    className={size ? `${styles.frame} ${styles.whole}` : styles.frame}
    style={size && ({ '--width': size.width, '--height': size.height } as CSSProperties)}
  >
    {children}
  </span>
)
