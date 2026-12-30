/** One of 256 levels of red, green or blue as an amount of light, from 0 to 1. sRGB and Display P3 share this curve. */
const toLight = (level: number) =>
  level <= 10.31475 ? level / 3294.6 : ((level / 255 + 0.055) / 1.055) ** 2.4

const fromLight = (light: number) =>
  255 * (light <= 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055)

const lightByLevel = Float32Array.from({ length: 256 }, (_unused, level) => toLight(level))

/** Fine enough that a rounded amount of light still gives the right level. */
const lightSteps = 8192
const levelByLight = Uint8ClampedArray.from({ length: lightSteps + 1 }, (_unused, step) =>
  Math.round(fromLight(step / lightSteps)),
)

/** Colors that sRGB cannot show become the nearest it can. */
const toLevel = (light: number) =>
  levelByLight[Math.round(Math.min(1, Math.max(0, light)) * lightSteps)]!

/**
 * Converts pixels from Display P3, the color space of iPhone photos, to sRGB, in place. Read as sRGB
 * without this, the colors would look faded. Firefox cannot convert them itself.
 */
export const convertDisplayP3ToSrgb = (pixels: Uint8ClampedArray) => {
  for (let index = 0; index < pixels.length; index += 4) {
    const red = lightByLevel[pixels[index]!]!
    const green = lightByLevel[pixels[index + 1]!]!
    const blue = lightByLevel[pixels[index + 2]!]!
    pixels[index] = toLevel(1.2249402 * red - 0.2249402 * green)
    pixels[index + 1] = toLevel(-0.0420569 * red + 1.0420569 * green)
    pixels[index + 2] = toLevel(-0.0196376 * red - 0.0786361 * green + 1.0982736 * blue)
  }
}

/** Finds the name of the color profile, which some versions store with a blank byte between letters. */
export const usesDisplayP3 = (file: ArrayBuffer) => {
  const text = new TextDecoder('latin1').decode(file)
  return text.includes('Display P3') || text.includes([...'Display P3'].join('\0'))
}
