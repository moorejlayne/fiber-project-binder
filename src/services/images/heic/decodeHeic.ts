import loadLibheif from 'libheif-js/libheif-wasm/libheif-bundle.mjs'
import { convertDisplayP3ToSrgb, usesDisplayP3 } from './displayP3'

/** Reads a HEIC photo into sRGB pixels. Slow and large, so run it through readHeic, in a worker. */
export const decodeHeic = async (file: ArrayBuffer) => {
  const { HeifDecoder } = loadLibheif()
  const images = new HeifDecoder().decode(file)
  // A file can hold several images, such as both halves of a spatial photo.
  const image = images.find((candidate) => candidate.is_primary()) ?? images[0]
  if (!image) throw new Error('The file has no image.')

  const pixels = await new Promise<ImageData | null>((resolve) =>
    image.display(new ImageData(image.get_width(), image.get_height()), resolve),
  )
  if (!pixels) throw new Error('The image could not be decoded.')
  if (usesDisplayP3(file)) convertDisplayP3ToSrgb(pixels.data)
  return pixels
}
