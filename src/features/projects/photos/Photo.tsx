import { useQuery } from '@tanstack/react-query'
import { type ComponentProps, useState } from 'react'
import { PictureFrame } from '../../../components/picture/PictureFrame'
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
  const { data: link, isError } = useQuery(photoLinkQuery(path))
  const [brokenLink, setBrokenLink] = useState<string>()
  const hasFailed = isError || (link !== undefined && link === brokenLink)

  return (
    <PictureFrame size={size}>
      {hasFailed && <span role="alert">The image could not be loaded.</span>}
      {link && !hasFailed && (
        <img src={link} alt={description} draggable={false} onError={() => setBrokenLink(link)} />
      )}
    </PictureFrame>
  )
}
