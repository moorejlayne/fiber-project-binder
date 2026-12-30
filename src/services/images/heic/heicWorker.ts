import { decodeHeic } from './decodeHeic'

/** Answers a file with its pixels, or with null when it cannot be read. */
self.onmessage = async ({ data: file }: MessageEvent<ArrayBuffer>) => {
  self.postMessage(await decodeHeic(file).catch(() => null))
}
