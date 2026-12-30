import { WifDrive } from '../../../enums/wifDrive'
import { WifShed } from '../../../enums/wifShed'
import { canFlipTieUp, getDrawdown, getLiftedShafts, getTieUp, type IsWarpOnTop } from '../drawdown'
import type { Color, Draft } from '../parseWif'

/** The ways to write down the same cloth: a tie-up for either shed, or the shafts to lift for each pick. */
export const DraftView = { ...WifShed, liftplan: 'liftplan' } as const
export type DraftView = keyof typeof DraftView

/** What to draw for one view of a draft. Lists start at number 1. */
export type DraftChart = {
  ends: number
  picks: number
  shafts: number
  threading: number[][]
  /** The shafts to mark for each treadle. Null for a liftplan. */
  tieUp: number[][] | null
  /** The treadles to mark for each pick, or the shafts in a liftplan. */
  rightMarks: number[][]
  /** The number of columns at the right: treadles, or shafts in a liftplan. */
  rightCount: number
  warpColors: Color[]
  weftColors: Color[]
  isWarpOnTop: IsWarpOnTop
}

/** The view that shows a draft as its file has it. */
export const getFileView = ({ drive, shed }: Draft): DraftView =>
  drive === WifDrive.liftplan ? DraftView.liftplan : (shed ?? WifShed.rising)

/** The views that show the same cloth as the file. */
export const getViews = (draft: Draft): DraftView[] => {
  const fileView = getFileView(draft)
  return Object.values(DraftView).filter(
    (view) =>
      view === fileView ||
      (draft.drive === WifDrive.treadled && (view === DraftView.liftplan || canFlipTieUp(draft))),
  )
}

export const getDraftChart = (draft: Draft, view: DraftView): DraftChart => {
  const { ends, picks, shafts, threading, warpColors, weftColors } = draft
  return {
    ends,
    picks,
    shafts,
    threading,
    warpColors,
    weftColors,
    isWarpOnTop: getDrawdown(draft),
    ...(view === DraftView.liftplan
      ? { tieUp: null, rightMarks: getLiftedShafts(draft), rightCount: shafts }
      : {
          tieUp: getTieUp(draft, view),
          rightMarks: draft.treadling,
          rightCount: draft.treadles,
        }),
  }
}
