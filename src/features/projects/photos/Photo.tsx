import { useQuery } from '@tanstack/react-query'
import { type CSSProperties, useState } from 'react'
import { photoLinkQuery } from '../api/photos/photoLinks'
import styles from './Photo.module.css'

/**
 * A stored picture. It fills the width of its card, cropped to the same shape as the others, unless it
 * has a size. The box has its shape before the picture loads.
 */
export const Photo = ({
  path,
  description,
  size,
}: {
  /** Where the file is stored. */
  path: string
  /** What screen readers read. Blank if the picture adds nothing to the text beside it. */
  description: string
  /** The picture's own size in pixels. Shows all of it, as large as fits in the window. */
  size?: { width: number; height: number }
}) => {
  const { data: link, isError } = useQuery(photoLinkQuery(path))
  const [brokenLink, setBrokenLink] = useState<string>()
  const hasFailed = isError || (link !== undefined && link === brokenLink)

  return (
    <span
      className={size ? `${styles.frame} ${styles.whole}` : styles.frame}
      style={size && ({ '--width': size.width, '--height': size.height } as CSSProperties)}
    >
      {hasFailed && <span role="alert">The image could not be loaded.</span>}
      {link && !hasFailed && (
        <img src={link} alt={description} draggable={false} onError={() => setBrokenLink(link)} />
      )}
    </span>
  )
}
