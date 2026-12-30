import { WifDrive } from '../../enums/wifDrive'
import { WifShed } from '../../enums/wifShed'
import { type Draft, numbersTo } from './parseWif'

/** Tells which thread shows at a crossing. Both are counted from 0. */
export type IsWarpOnTop = (endIndex: number, pickIndex: number) => boolean

/**
 * Works out the cloth. Nothing is worked out for a crossing until it is asked for, because a real draft has
 * hundreds of thousands of them.
 */
export const getDrawdown = (draft: Draft): IsWarpOnTop => {
  const { shafts, threading, tieUp, treadling, drive } = draft
  const isSinking = draft.shed === WifShed.sinking
  // One place per shaft of every pick: 1 if a treadle or the liftplan moves that shaft.
  const movedShafts = new Uint8Array(treadling.length * shafts)
  for (const [pickIndex, numbers] of treadling.entries())
    for (const number of numbers)
      for (const shaft of drive === WifDrive.liftplan ? [number] : tieUp[number - 1]!)
        movedShafts[pickIndex * shafts + shaft - 1] = 1

  return (endIndex, pickIndex) =>
    threading[endIndex]!.some((shaft) => movedShafts[pickIndex * shafts + shaft - 1] === 1) !==
    isSinking
}

/** The tie-up as a loom with a rising shed needs it: the shafts that each treadle lifts. */
export const getRisingTieUp = ({ tieUp, shafts, shed }: Draft) =>
  shed === WifShed.sinking
    ? tieUp.map((sinkingShafts) =>
        numbersTo(shafts).filter((shaft) => !sinkingShafts.includes(shaft)),
      )
    : tieUp
