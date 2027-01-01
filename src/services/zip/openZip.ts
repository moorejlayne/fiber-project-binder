import { getChecksum } from './checksum'
import { signatures } from './makeZip'

const endSize = 22
const entrySize = 46
const headerSize = 30
const longestComment = 0xffff

const readBytes = async (file: Blob, start: number, size: number) => {
  const part = file.slice(start, start + size)
  if (part.size < size) throw new Error('The zip file is cut off.')
  return new DataView(await part.arrayBuffer())
}

/** The contents of a zip file end with this, possibly followed by a comment. */
const findEnd = async (file: Blob) => {
  const size = Math.min(file.size, endSize + longestComment)
  const view = await readBytes(file, file.size - size, size)
  for (let position = size - endSize; position >= 0; position -= 1)
    if (view.getUint32(position, true) === signatures.end)
      return {
        entryCount: view.getUint16(position + 10, true),
        entriesSize: view.getUint32(position + 12, true),
        entriesStart: view.getUint32(position + 16, true),
      }
  throw new Error('This is not a zip file.')
}

type Entry = {
  method: number
  checksum: number
  packedSize: number
  start: number
}

const readEntry = async (file: Blob, { method, checksum, packedSize, start }: Entry) => {
  const header = await readBytes(file, start, headerSize)
  const contentStart = start + headerSize + header.getUint16(26, true) + header.getUint16(28, true)
  const packed = file.slice(contentStart, contentStart + packedSize)
  // 8 is how computers make files smaller when they zip a folder.
  const content =
    method === 8
      ? await new Response(
          packed.stream().pipeThrough(new DecompressionStream('deflate-raw')),
        ).blob()
      : packed
  if (getChecksum(new Uint8Array(await content.arrayBuffer())) !== checksum)
    throw new Error('A file in the zip file is damaged.')
  return content
}

/**
 * Lists what is in a zip file, also in one that a computer made again from an unpacked folder. Each file is
 * read only when asked for, and fails if it is damaged.
 */
export const openZip = async (file: Blob) => {
  const { entryCount, entriesSize, entriesStart } = await findEnd(file)
  const view = await readBytes(file, entriesStart, entriesSize)
  const files = new Map<string, () => Promise<Blob>>()
  let position = 0
  for (let index = 0; index < entryCount; index += 1) {
    const nameSize = view.getUint16(position + 28, true)
    const name = new TextDecoder().decode(
      new Uint8Array(view.buffer, position + entrySize, nameSize),
    )
    const entry = {
      method: view.getUint16(position + 10, true),
      checksum: view.getUint32(position + 16, true),
      packedSize: view.getUint32(position + 20, true),
      start: view.getUint32(position + 42, true),
    }
    files.set(name, () => readEntry(file, entry))
    position +=
      entrySize +
      nameSize +
      view.getUint16(position + 30, true) +
      view.getUint16(position + 32, true)
  }
  return files
}
