import { useQuery } from '@tanstack/react-query'
import { type ComponentProps, useState } from 'react'
import { notSavedText } from '../../../components/layout/messages/notSavedText'
import { PictureFrame } from '../../../components/picture/PictureFrame'
import { useIsOnline } from '../../../services/connection/useIsOnline'
import { getPhotoAddress } from '../../../services/supabase/client'
import { photoLinkQuery } from '../api/photos/photoLinks'

/** A stored picture. */
export const Photo = ({
  path,
  description,
  size,
}: {
  /** Where the file is stored. */
  path: string
  /** What screen readers read. Blank if the picture adds nothing to the text beside it. */
  description: string
} & Pick<ComponentProps<typeof PictureFrame>, 'size'>) => {
  const isOnline = useIsOnline()
  const { data: workingLink, isLoadingError } = useQuery(photoLinkQuery(path))
  // Without a connection, the service worker answers with the saved file, which needs no working link.
  const link = workingLink ?? (isOnline ? undefined : getPhotoAddress(path))
  const [brokenLink, setBrokenLink] = useState<string>()
  const hasFailed = isLoadingError || (link !== undefined && link === brokenLink)

  return (
    <PictureFrame size={size}>
      {hasFailed && (
        <span role="alert">{isOnline ? 'The image could not be loaded.' : notSavedText}</span>
      )}
      {link && !hasFailed && (
        <img
          src={link}
          // Otherwise the service worker may not read the file, and would not save it.
          crossOrigin="anonymous"
          alt={description}
          draggable={false}
          onError={() => setBrokenLink(link)}
        />
      )}
    </PictureFrame>
  )
}
