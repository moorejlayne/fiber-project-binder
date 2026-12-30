import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { photoLinkQuery } from '../api/photos/photoLinks'
import styles from './PhotoThumbnail.module.css'

/** A small picture that fills the width of its card. The box has its size before the picture loads. */
export const PhotoThumbnail = ({
  path,
  description,
}: {
  /** Where the thumbnail is stored. */
  path: string
  /** What screen readers read. */
  description: string
}) => {
  const { data: link, isError } = useQuery(photoLinkQuery(path))
  const [brokenLink, setBrokenLink] = useState<string>()
  const hasFailed = isError || (link !== undefined && link === brokenLink)

  return (
    <div className={styles.frame}>
      {hasFailed && <p role="alert">The image could not be loaded.</p>}
      {link && !hasFailed && (
        <img src={link} alt={description} draggable={false} onError={() => setBrokenLink(link)} />
      )}
    </div>
  )
}
