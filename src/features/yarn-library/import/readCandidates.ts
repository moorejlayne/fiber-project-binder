import type { Fiber } from '../../../enums/fiber'
import { fiberLabels } from '../../projects/projectLabels'
import type { LibraryYarn } from '../api/libraryQueries'

/** A color from an import file, with the same fields as a yarn in the library. */
export type CandidateYarn = Omit<LibraryYarn, 'id' | 'origin' | 'hidden_at' | 'project_yarns'>

export type Candidates = {
  yarns: CandidateYarn[]
  /** The keys of the lines of which the file has every color. Only their colors can be missing from it. */
  completeLines: Set<string>
}

/** Says what is wrong with an import file, in words for the person who chose it. */
export class CandidateFileError extends Error {}

const joinKey = (...parts: string[]) =>
  JSON.stringify(parts.map((part) => part.trim().toLowerCase()))

export const getLineKey = ({ brand, line }: Pick<CandidateYarn, 'brand' | 'line'>) =>
  joinKey(brand, line)

/** What makes two colors the same one. The database has the same rule, library_yarns_catalog_key. */
export const getYarnKey = ({
  brand,
  line,
  color_name,
  color_number,
}: Pick<CandidateYarn, 'brand' | 'line' | 'color_name' | 'color_number'>) =>
  joinKey(brand, line, color_number || color_name)

const fibersByLabel = new Map(
  Object.entries(fiberLabels).map(([fiber, label]) => [label.toLowerCase(), fiber as Fiber]),
)

const readEntry = (entry: unknown, place: string) => {
  if (typeof entry !== 'object' || entry === null)
    throw new CandidateFileError(`${place} is not a color.`)
  const fields = entry as Record<string, unknown>

  const readText = (field: string) => {
    const value = fields[field] ?? ''
    if (typeof value !== 'string' && typeof value !== 'number')
      throw new CandidateFileError(`${place} has a ${field} that is not text.`)
    return String(value).trim()
  }
  const readRequiredText = (field: string) => {
    const text = readText(field)
    if (!text) throw new CandidateFileError(`${place} has no ${field}.`)
    return text
  }

  const hex = readRequiredText('hex')
  if (!/^#[0-9a-f]{6}$/i.test(hex))
    throw new CandidateFileError(`${place} has the hex code "${hex}", which is not like #35496B.`)

  const fiberLabel = readText('fiber')
  const fiber = fibersByLabel.get(fiberLabel.toLowerCase()) ?? null
  if (fiberLabel && !fiber)
    throw new CandidateFileError(
      `${place} has the fiber "${fiberLabel}". The choices are ${Object.values(fiberLabels).join(', ')}.`,
    )

  const yarn: CandidateYarn = {
    brand: readRequiredText('brand'),
    line: readRequiredText('line'),
    color_name: readRequiredText('color_name'),
    color_number: readText('color_number'),
    hex: hex.toUpperCase(),
    fiber,
    size: readText('size'),
    source_url: readText('source_url') || null,
    notes: readText('notes') || null,
  }
  return { yarn, isComplete: fields.is_complete_pull === true }
}

const parseList = (text: string) => {
  let entries: unknown
  try {
    entries = JSON.parse(text)
  } catch {
    throw new CandidateFileError('It is not a JSON file.')
  }
  if (!Array.isArray(entries) || entries.length === 0)
    throw new CandidateFileError('It has no list of colors.')
  return entries as unknown[]
}

/** Reads import files, made by the update-yarn-colors skill or by hand. Any mistake refuses them all. */
export const readCandidates = (texts: string[]): Candidates => {
  const entries = texts.flatMap(parseList).map((entry, index) => {
    return readEntry(entry, `Color ${index + 1}`)
  })

  const yarnKeys = new Set<string>()
  for (const { yarn } of entries) {
    const key = getYarnKey(yarn)
    if (yarnKeys.has(key))
      throw new CandidateFileError(
        `${yarn.brand} ${yarn.line} ${yarn.color_name} is listed more than once.`,
      )
    yarnKeys.add(key)
  }

  const incompleteLines = new Set(
    entries.filter(({ isComplete }) => !isComplete).map(({ yarn }) => getLineKey(yarn)),
  )
  const yarns = entries.map(({ yarn }) => yarn)
  return {
    yarns,
    completeLines: new Set(yarns.map(getLineKey).filter((key) => !incompleteLines.has(key))),
  }
}
