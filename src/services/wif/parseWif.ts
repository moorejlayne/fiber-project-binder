import { WifDrive } from '../../enums/wifDrive'
import { WifShed } from '../../enums/wifShed'

/** Red, green and blue, each from 0 to 255. */
export type Color = readonly [red: number, green: number, blue: number]

/** What a WIF file says. Shafts, treadles, ends and picks are numbered from 1, and lists start at number 1. */
export type Draft = {
  ends: number
  picks: number
  shafts: number
  treadles: number
  /** Null if the file does not say. It is then drawn as rising. */
  shed: WifShed | null
  /** Null if the file has neither a treadling nor a liftplan. */
  drive: WifDrive | null
  /** The shafts that each end is on. */
  threading: number[][]
  /** The shafts tied to each treadle. Empty for a liftplan. */
  tieUp: number[][]
  /** The treadles pressed for each pick, or the shafts if it is a liftplan. */
  treadling: number[][]
  warpColors: Color[]
  weftColors: Color[]
  /** What was missing or unclear, for people to read. */
  warnings: string[]
}

/** Far more than any loom, so that a damaged file cannot use up the memory. */
const mostThreads = 10_000
const mostShafts = 1_000

const white: Color = [255, 255, 255]
const black: Color = [0, 0, 0]

/** Section and setting names are not case-sensitive, so they are kept in lower case. */
type Section = Map<string, string>

const readSections = (text: string) => {
  const sections = new Map<string, Section>()
  let section: Section | undefined
  let unreadableLineCount = 0
  for (const rawLine of text.split(/\r\n|\n|\r/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith(';')) continue
    const sectionName = /^\[(.+)\]$/.exec(line)?.[1]?.trim().toLowerCase()
    const equalsIndex = line.indexOf('=')
    if (sectionName) {
      section = sections.get(sectionName) ?? new Map<string, string>()
      sections.set(sectionName, section)
    } else if (section && equalsIndex > 0) {
      section.set(
        line.slice(0, equalsIndex).trim().toLowerCase(),
        line.slice(equalsIndex + 1).trim(),
      )
    } else unreadableLineCount += 1
  }
  return { sections, unreadableLineCount }
}

/** Reads "1,3,5". Zero means none, and is left out. */
const readNumbers = (value: string | undefined) =>
  (value ?? '')
    .split(',')
    .map(Number)
    .filter((number) => Number.isInteger(number) && number > 0)

/** The first whole number in a value, or null. */
const readNumber = (value: string | undefined) => {
  const number = parseInt(value ?? '', 10)
  return Number.isNaN(number) ? null : number
}

/** The numbers 1, 2, 3 and so on. */
export const numbersTo = (last: number) => [...Array(last).keys()].map((index) => index + 1)

const highest = (numbers: Iterable<number>) => {
  let result = 0
  for (const number of numbers) if (number > result) result = number
  return result
}

/** Reads a section with a list of numbers per line, such as "12=1,3" for end 12. */
const readLists = (section: Section | undefined) =>
  new Map([...(section ?? [])].map(([key, value]) => [Number(key), readNumbers(value)]))

const countFrom = (lists: Map<number, number[]>) =>
  highest([...lists].filter(([, numbers]) => numbers.length > 0).map(([number]) => number))

const largestIn = (lists: Map<number, number[]>) => highest([...lists.values()].flat())

/** The lists in order, with an empty one where the file has none. */
const inOrder = (lists: Map<number, number[]>, count: number, largest: number) =>
  numbersTo(count).map((position) =>
    (lists.get(position) ?? []).filter((number) => number <= largest),
  )

const readPalette = (sections: Map<string, Section>) => {
  const range = (sections.get('color palette')?.get('range') ?? '').split(',').map(Number)
  const [lowest = 0, top = 0] = range
  const span = top > lowest ? { lowest, size: top - lowest } : { lowest: 0, size: 255 }
  const palette = new Map<number, Color>()
  for (const [key, value] of sections.get('color table') ?? []) {
    const [red, green, blue] = value
      .split(',')
      .map((part) =>
        Math.min(255, Math.max(0, Math.round(((Number(part) - span.lowest) / span.size) * 255))),
      )
    if (![red, green, blue].some((part) => part === undefined || Number.isNaN(part)))
      palette.set(Number(key), [red!, green!, blue!])
  }
  return palette
}

/** Decides the color of each thread: its own, or else the one for the whole warp or weft. */
const readColors = (
  sections: Map<string, Section>,
  threadKind: 'warp' | 'weft',
  count: number,
  palette: Map<number, Color>,
) => {
  const colorNumbers = sections.get(`${threadKind} colors`)
  const usualColor = palette.get(readNumber(sections.get(threadKind)?.get('color')) ?? 0)
  let hasEveryColor = true
  const colors = numbersTo(count).map((position) => {
    const ownNumber = readNumber(colorNumbers?.get(String(position)))
    const color = (ownNumber !== null && palette.get(ownNumber)) || usualColor
    if (!color) hasEveryColor = false
    return color ?? (threadKind === 'warp' ? white : black)
  })
  return { colors, hasEveryColor }
}

const readShed = (value: string | undefined) => {
  if (value === undefined) return null
  return /^(true|on|yes|1)$/i.test(value) ? WifShed.rising : WifShed.sinking
}

/**
 * Reads the text of a WIF file. Files are often incomplete, so this reads what it can, and lists the rest
 * as warnings. Returns null if there is no draft in the text at all.
 */
export const parseWif = (text: string): Draft | null => {
  const { sections, unreadableLineCount } = readSections(text)
  const threading = readLists(sections.get('threading'))
  const tieUp = readLists(sections.get('tieup'))
  const treadling = readLists(sections.get('treadling'))
  const liftplan = readLists(sections.get('liftplan'))
  if (![threading, treadling, liftplan].some(countFrom)) return null

  // A file can have both. The treadling says more, but means nothing without its tie-up.
  const isTreadled = countFrom(treadling) > 0 && (countFrom(tieUp) > 0 || countFrom(liftplan) === 0)
  const isLiftplan = !isTreadled && countFrom(liftplan) > 0
  const usedTieUp = isTreadled ? tieUp : new Map<number, number[]>()
  const usedTreadling = isLiftplan ? liftplan : treadling

  const warnings: string[] = []
  /** What the file states, or more if it uses more than that. */
  const getCount = (stated: string | undefined, used: number, most: number, name: string) => {
    const count = Math.max(readNumber(stated) ?? 0, used)
    if (count <= most) return count
    warnings.push(`The file has more than ${most} ${name}, so the rest are left out.`)
    return most
  }
  const weaving = sections.get('weaving')
  const statedEnds = sections.get('warp')?.get('threads')
  const statedPicks = sections.get('weft')?.get('threads')
  const ends = getCount(statedEnds, countFrom(threading), mostThreads, 'ends')
  const picks = getCount(statedPicks, countFrom(usedTreadling), mostThreads, 'picks')
  const shafts = getCount(
    weaving?.get('shafts'),
    Math.max(largestIn(threading), largestIn(isLiftplan ? liftplan : usedTieUp)),
    mostShafts,
    'shafts',
  )
  const treadles = isLiftplan
    ? 0
    : getCount(
        weaving?.get('treadles'),
        Math.max(countFrom(usedTieUp), largestIn(usedTreadling)),
        mostShafts,
        'treadles',
      )

  const palette = readPalette(sections)
  const warp = readColors(sections, 'warp', ends, palette)
  const weft = readColors(sections, 'weft', picks, palette)
  const shed = readShed(weaving?.get('rising shed'))

  if (countFrom(threading) === 0) warnings.push('The file has no threading.')
  if (!isTreadled && !isLiftplan) warnings.push('The file has no treadling or liftplan.')
  if (isTreadled && countFrom(tieUp) === 0) warnings.push('The file has no tie-up.')
  if (shed === null)
    warnings.push(
      'The file does not say whether the shed is rising or sinking. It is drawn as rising.',
    )
  if (!warp.hasEveryColor) warnings.push('Some warp colors are missing, and are drawn in white.')
  if (!weft.hasEveryColor) warnings.push('Some weft colors are missing, and are drawn in black.')
  if (unreadableLineCount > 0)
    warnings.push(
      `${unreadableLineCount} ${unreadableLineCount === 1 ? 'line' : 'lines'} could not be read.`,
    )

  return {
    ends,
    picks,
    shafts,
    treadles,
    shed,
    drive: isTreadled ? WifDrive.treadled : isLiftplan ? WifDrive.liftplan : null,
    threading: inOrder(threading, ends, shafts),
    tieUp: inOrder(usedTieUp, treadles, shafts),
    treadling: inOrder(usedTreadling, picks, isLiftplan ? shafts : treadles),
    warpColors: warp.colors,
    weftColors: weft.colors,
    warnings,
  }
}

/** Older programs write WIF files in the Windows character set rather than UTF-8. */
export const readWifFile = async (file: Blob) => {
  const bytes = await file.arrayBuffer()
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}
