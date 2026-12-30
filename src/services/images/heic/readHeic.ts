/**
 * Reads a HEIC photo, which Firefox and Chrome cannot open. The decoder downloads only when this first
 * runs, and works in the background so the page stays responsive.
 */
export const readHeic = async (file: Blob) => {
  const buffer = await file.arrayBuffer()
  const worker = new Worker(new URL('./heicWorker.ts', import.meta.url), { type: 'module' })
  try {
    return await new Promise<ImageData>((resolve, reject) => {
      worker.onmessage = ({ data: pixels }: MessageEvent<ImageData | null>) =>
        pixels ? resolve(pixels) : reject(new Error('The HEIC file could not be read.'))
      worker.onerror = () => reject(new Error('The HEIC decoder could not be loaded.'))
      worker.postMessage(buffer, [buffer])
    })
  } finally {
    // Frees the memory, which is over 100 MB for a typical photo.
    worker.terminate()
  }
}
