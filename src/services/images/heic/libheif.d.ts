/** The parts of libheif that the app uses. The package describes its types only for another file. */
declare module 'libheif-js/libheif-wasm/libheif-bundle.mjs' {
  type HeifImage = {
    is_primary: () => boolean
    get_width: () => number
    get_height: () => number
    /** Fills the pixels, then passes them on, or null when that fails. */
    display: (pixels: ImageData, onDone: (pixels: ImageData | null) => void) => void
  }
  const loadLibheif: () => {
    HeifDecoder: new () => { decode: (file: ArrayBuffer) => HeifImage[] }
  }
  export default loadLibheif
}
