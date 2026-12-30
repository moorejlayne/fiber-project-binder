import { YarnOrigin } from '../../../enums/yarnOrigin'
import type { AcceptedImport } from '../api/libraryMutations'
import type { LibraryYarn } from '../api/libraryQueries'
import { type Candidates, type CandidateYarn, getLineKey, getYarnKey } from './readCandidates'

export const ChangeKind = {
  added: 'added',
  modified: 'modified',
  removed: 'removed',
  previouslyDeleted: 'previouslyDeleted',
} as const
export type ChangeKind = keyof typeof ChangeKind

/** One difference between an import file and the catalog, to accept or not. */
export type YarnChange = {
  key: string
  kind: ChangeKind
  /** The color as it will be, or as it is now if it would be removed. */
  yarn: CandidateYarn
  existing?: LibraryYarn
  changedFields: (keyof CandidateYarn)[]
}

/** A blank in the file means that it does not say, so the catalog keeps what it has. */
const fillBlanks = (candidate: CandidateYarn, existing: LibraryYarn): CandidateYarn => ({
  ...candidate,
  color_number: candidate.color_number || existing.color_number,
  fiber: candidate.fiber ?? existing.fiber,
  size: candidate.size || existing.size,
  source_url: candidate.source_url ?? existing.source_url,
  notes: candidate.notes ?? existing.notes,
})

const compareWithExisting = (candidate: CandidateYarn, existing: LibraryYarn) => {
  const yarn = fillBlanks(candidate, existing)
  const changedFields = (Object.keys(yarn) as (keyof CandidateYarn)[]).filter((field) =>
    field === 'hex'
      ? yarn.hex.toLowerCase() !== existing.hex.toLowerCase()
      : yarn[field] !== existing[field],
  )
  return { yarn, changedFields }
}

/** Lists what an import would change in the catalog. Custom yarns are never part of it. */
export const compareCandidates = (
  { yarns: candidates, completeLines }: Candidates,
  library: LibraryYarn[],
): YarnChange[] => {
  const catalog = library.filter((yarn) => yarn.origin === YarnOrigin.default)
  const catalogByKey = new Map(catalog.map((yarn) => [getYarnKey(yarn), yarn]))
  const candidateKeys = new Set(candidates.map(getYarnKey))

  const changes = candidates.flatMap((candidate): YarnChange[] => {
    const key = getYarnKey(candidate)
    const existing = catalogByKey.get(key)
    if (!existing) return [{ key, kind: ChangeKind.added, yarn: candidate, changedFields: [] }]
    const { yarn, changedFields } = compareWithExisting(candidate, existing)
    if (existing.hidden_at)
      return [{ key, kind: ChangeKind.previouslyDeleted, yarn, existing, changedFields }]
    if (changedFields.length === 0) return []
    return [{ key, kind: ChangeKind.modified, yarn, existing, changedFields }]
  })

  const removed = catalog
    .filter(
      (yarn) =>
        !yarn.hidden_at &&
        completeLines.has(getLineKey(yarn)) &&
        !candidateKeys.has(getYarnKey(yarn)),
    )
    .map((yarn) => ({
      key: getYarnKey(yarn),
      kind: ChangeKind.removed,
      yarn,
      existing: yarn,
      changedFields: [],
    }))
  return [...changes, ...removed]
}

/** Sorts accepted changes into what the database is asked to do. */
export const toAcceptedImport = (changes: YarnChange[]): AcceptedImport => ({
  added: changes.filter(({ kind }) => kind === ChangeKind.added).map(({ yarn }) => yarn),
  updated: changes.flatMap(({ kind, yarn, existing }) =>
    existing && kind !== ChangeKind.removed ? [{ ...yarn, id: existing.id }] : [],
  ),
  removed: changes.flatMap(({ kind, existing }) =>
    existing && kind === ChangeKind.removed ? [existing.id] : [],
  ),
})
