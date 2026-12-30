import { WifDrive } from '../../enums/wifDrive'
import { WifShed } from '../../enums/wifShed'
import { type Draft, numbersTo } from './parseWif'

/** Tells which thread shows at a crossing. Both are counted from 0. */
export type IsWarpOnTop = (endIndex: number, pickIndex: number) => boolean

/** The other shafts: those that stay down when these are lifted. */
const getOtherShafts = (shafts: number[], shaftCount: number) => {
  const known = new Set(shafts)
  return numbersTo(shaftCount).filter((shaft) => !known.has(shaft))
}

/** The shafts that a treadle or the liftplan moves for each pick. Whether that is up depends on the shed. */
const getMovedShafts = ({ drive, tieUp, treadling }: Draft) =>
  drive === WifDrive.liftplan
    ? treadling
    : treadling.map((treadles) => [...new Set(treadles.flatMap((treadle) => tieUp[treadle - 1]!))])

/** The shafts that are up for each pick. */
export const getLiftedShafts = (draft: Draft) => {
  const movedShafts = getMovedShafts(draft)
  return draft.shed === WifShed.sinking
    ? movedShafts.map((shafts) => getOtherShafts(shafts, draft.shafts))
    : movedShafts
}

/**
 * Works out the cloth. Nothing is worked out for a crossing until it is asked for, because a real draft has
 * hundreds of thousands of them.
 */
export const getDrawdown = (draft: Draft): IsWarpOnTop => {
  const { shafts, threading } = draft
  const isSinking = draft.shed === WifShed.sinking
  // One place per shaft of every pick: 1 if that shaft moves.
  const isMoved = new Uint8Array(draft.picks * shafts)
  for (const [pickIndex, movedShafts] of getMovedShafts(draft).entries())
    for (const shaft of movedShafts) isMoved[pickIndex * shafts + shaft - 1] = 1

  return (endIndex, pickIndex) =>
    threading[endIndex]!.some((shaft) => isMoved[pickIndex * shafts + shaft - 1] === 1) !==
    isSinking
}

/**
 * Whether the tie-up can be turned into one for the other kind of shed that weaves the same cloth. With two
 * treadles on a pick it cannot: a rising shed lifts what either lifts, but the opposite tie-up would lift
 * only what both lift.
 */
export const canFlipTieUp = ({ treadling }: Draft) =>
  treadling.every((treadles) => treadles.length === 1)

/** The tie-up that weaves this cloth on a loom with this shed, if there is one. Otherwise the file's own. */
export const getTieUp = (draft: Draft, shed: WifShed) =>
  shed === (draft.shed ?? WifShed.rising) || !canFlipTieUp(draft)
    ? draft.tieUp
    : draft.tieUp.map((shafts) => getOtherShafts(shafts, draft.shafts))
