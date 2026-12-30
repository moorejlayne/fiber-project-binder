import { readHeic } from './heic/readHeic'

/** The longest side in pixels. On real photos, this looked the same as the originals. */
const photoLength = 2000
/** Sharp on a card up to 400 px wide on a high-resolution screen. */
const thumbnailLength = 800

const openImage = async (file: Blob) => {
  try {
    return await createImageBitmap(file)
  } catch {
    // Safari opens HEIC itself. Other browsers get here, as does a file that is no image at all.
    return createImageBitmap(await readHeic(file))
  }
}

/** Shrinks an image until its longest side fits. A smaller one keeps its size. */
const shrink = (image: ImageBitmap | HTMLCanvasElement, length: number) => {
  const scale = Math.min(1, length / Math.max(image.width, image.height))
  const width = Math.max(1, Math.round(image.width * scale))
  const height = Math.max(1, Math.round(image.height * scale))
  let source = image
  // Halving in steps keeps fine threads from turning into false patterns.
  do {
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(width, Math.round(source.width / 2))
    canvas.height = Math.max(height, Math.round(source.height / 2))
    const context = canvas.getContext('2d')!
    context.imageSmoothingQuality = 'high'
    // JPEG has no transparency, and would show it as black.
    context.fillStyle = 'white'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(source, 0, 0, canvas.width, canvas.height)
    source = canvas
  } while (source.width > width || source.height > height)
  return source as HTMLCanvasElement
}

const toJpeg = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (jpeg) => (jpeg ? resolve(jpeg) : reject(new Error('The image is too large.'))),
      'image/jpeg',
      0.85,
    ),
  )

/**
 * Turns an image file into the two JPEGs the app stores: the photo, and a thumbnail for cards. This also
 * leaves out what cameras hide in a file, such as where the photo was taken.
 */
export const prepareImage = async (file: Blob) => {
  const image = await openImage(file)
  const photo = shrink(image, photoLength)
  image.close()
  const { width, height } = photo
  return {
    photo: await toJpeg(photo),
    thumbnail: await toJpeg(shrink(photo, thumbnailLength)),
    width,
    height,
  }
}
