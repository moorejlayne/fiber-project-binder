import { getChecksum } from './checksum'

export type NamedFile = {
  /** With slashes for folders, such as "Photos/scarf.jpg". */
  name: string
  content: Blob
}

/** The marks that start each part of a zip file. */
export const signatures = { file: 0x04034b50, entry: 0x02014b50, end: 0x06054b50 }

/** Writes numbers as a zip file has them, each with its size in bytes. */
const writeNumbers = (numbers: [bytes: 2 | 4, value: number][]) => {
  const view = new DataView(new ArrayBuffer(numbers.reduce((total, [bytes]) => total + bytes, 0)))
  let position = 0
  for (const [bytes, value] of numbers) {
    if (bytes === 2) view.setUint16(position, value, true)
    else view.setUint32(position, value, true)
    position += bytes
  }
  return view.buffer
}

/**
 * Puts files in one zip file, without making them smaller, because photos and PDFs already are. The format is
 * at https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT. This simple form holds up to 4 GB and 65,535
 * files, far more than the photo storage has room for.
 *
 * The contents stay blobs, which a browser can keep on disk, so that many photos do not fill the memory.
 */
export const makeZip = async (files: NamedFile[], madeAt: Date) => {
  const contents: BlobPart[] = []
  const entries: BlobPart[] = []
  let contentsSize = 0
  let entriesSize = 0
  const time =
    (madeAt.getHours() << 11) | (madeAt.getMinutes() << 5) | Math.floor(madeAt.getSeconds() / 2)
  const day =
    ((madeAt.getFullYear() - 1980) << 9) | ((madeAt.getMonth() + 1) << 5) | madeAt.getDate()

  for (const { name, content } of files) {
    const nameBytes = new TextEncoder().encode(name)
    const shared: [2 | 4, number][] = [
      [2, 20], // Version of the format
      [2, 0x0800], // The name is UTF-8
      [2, 0], // Stored as it is
      [2, time],
      [2, day],
      [4, getChecksum(new Uint8Array(await content.arrayBuffer()))],
      [4, content.size],
      [4, content.size],
      [2, nameBytes.length],
      [2, 0], // No extra fields
    ]
    const header = writeNumbers([[4, signatures.file], ...shared])
    contents.push(header, nameBytes, content)
    const entry = writeNumbers([
      [4, signatures.entry],
      [2, 20], // Made by the same version
      ...shared,
      [2, 0], // No comment
      [2, 0], // On the first disk
      [2, 0],
      [4, 0],
      [4, contentsSize],
    ])
    entries.push(entry, nameBytes)
    contentsSize += header.byteLength + nameBytes.length + content.size
    entriesSize += entry.byteLength + nameBytes.length
  }
  const end = writeNumbers([
    [4, signatures.end],
    [2, 0],
    [2, 0],
    [2, files.length],
    [2, files.length],
    [4, entriesSize],
    [4, contentsSize],
    [2, 0],
  ])
  return new Blob([...contents, ...entries, end], { type: 'application/zip' })
}
