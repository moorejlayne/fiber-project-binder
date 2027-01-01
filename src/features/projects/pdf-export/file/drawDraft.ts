import { WifShed } from '../../../../enums/wifShed'
import { type Box, drawStripChart, type StripChart } from '../../../../services/pdf/stripChart'
import type { Pdf } from '../../../../services/pdf/openPdf'
import { getLabels } from '../../../../services/wif/chart/chartLayout'
import {
  type DraftChart,
  getDraftChart,
  getFileView,
} from '../../../../services/wif/chart/draftChart'
import type { Draft } from '../../../../services/wif/parseWif'
import type { WifBlock } from '../content/contentTree'
import { BlockKind } from '../layout/pageFormats'

const shedLabels: Record<WifShed, string> = {
  [WifShed.rising]: 'Rising shed',
  [WifShed.sinking]: 'Sinking shed',
}

/** Viewers smooth a picture with one pixel per thread when they enlarge it, so each gets several. */
const getPixelsPerThread = ({ ends, picks }: DraftChart) =>
  Math.max(1, Math.min(8, Math.floor(3000 / Math.max(ends, picks))))

/** Draws the cloth, with end 1 at the right and pick 1 at the top. */
const makeClothPicture = (chart: DraftChart) => {
  const { ends, picks, warpColors, weftColors, isWarpOnTop } = chart
  const threads = document.createElement('canvas')
  threads.width = ends
  threads.height = picks
  const image = new ImageData(ends, picks)
  for (let pickIndex = 0; pickIndex < picks; pickIndex += 1)
    for (let column = 0; column < ends; column += 1) {
      const endIndex = ends - 1 - column
      const color = isWarpOnTop(endIndex, pickIndex)
        ? warpColors[endIndex]!
        : weftColors[pickIndex]!
      image.data.set([...color, 255], (pickIndex * ends + column) * 4)
    }
  threads.getContext('2d')!.putImageData(image, 0, 0)

  const scale = getPixelsPerThread(chart)
  const enlarged = document.createElement('canvas')
  enlarged.width = ends * scale
  enlarged.height = picks * scale
  const context = enlarged.getContext('2d', { alpha: false })!
  context.imageSmoothingEnabled = false
  context.drawImage(threads, 0, 0, enlarged.width, enlarged.height)
  return enlarged.toDataURL()
}

/** Room for numbers beside the cloth. */
const labelRoom = 16

const drawCloth = (
  { document, setFont }: Pdf,
  chart: DraftChart,
  box: Box,
  hasNumbers: boolean,
) => {
  const { ends, picks } = chart
  if (ends === 0 || picks === 0) return
  const room = hasNumbers ? labelRoom : 0
  const square = Math.min((box.width - room) / ends, (box.height - room) / picks)
  const [width, height] = [ends * square, picks * square]
  document.image(makeClothPicture(chart), box.left, box.top, { width, height })
  if (!hasNumbers) return
  setFont('body', 'latin', 6).fillColor('#6e6b63')
  for (const end of getLabels(ends, square, 18, 10)) {
    const left = box.left + (ends - end + 0.5) * square
    document.text(
      String(end),
      left - document.widthOfString(String(end)) / 2,
      box.top + height + 6,
      {
        lineBreak: false,
        baseline: 'middle',
      },
    )
  }
  for (const pick of getLabels(picks, square, 9, 10))
    document.text(String(pick), box.left + width + 3, box.top + (pick - 0.5) * square, {
      lineBreak: false,
      baseline: 'middle',
    })
}

const getTieUpChart = ({ rightCount, shafts, tieUp }: DraftChart): StripChart => ({
  longCount: rightCount,
  crossCount: shafts,
  marks: tieUp ?? [],
  isLongDown: false,
  isLongReversed: false,
  isCrossReversed: true,
  isWhole: true,
})

/** What to say about a part of a draft besides its name. */
export const describeDraftPart = ({ kind }: WifBlock, draft: Draft) =>
  (kind === BlockKind.wifTieUp || kind === BlockKind.wifPreview) && draft.treadles > 0
    ? shedLabels[draft.shed ?? WifShed.rising]
    : null

/** Draws a part of a draft in its place. */
export const drawDraft = (
  pdf: Pdf,
  { kind }: WifBlock,
  draft: Draft,
  box: Box,
  isRotated: boolean,
) => {
  const chart = getDraftChart(draft, getFileView(draft))
  switch (kind) {
    case BlockKind.wifPreview: {
      if (!chart.tieUp) return drawCloth(pdf, chart, box, false)
      const tieUpWidth = box.width * 0.24
      drawCloth(pdf, chart, { ...box, width: box.width - tieUpWidth - 8 }, false)
      return drawStripChart(pdf, getTieUpChart(chart), {
        ...box,
        left: box.left + box.width - tieUpWidth,
        width: tieUpWidth,
      })
    }
    case BlockKind.wifDrawdown:
      return drawCloth(pdf, chart, box, true)
    case BlockKind.wifTieUp:
      return drawStripChart(pdf, getTieUpChart(chart), box)
    case BlockKind.wifThreading:
      return drawStripChart(
        pdf,
        {
          longCount: chart.ends,
          crossCount: chart.shafts,
          marks: chart.threading,
          // Turned a quarter to the left, end 1 is at the top and shaft 1 at the right.
          isLongDown: isRotated,
          isLongReversed: !isRotated,
          isCrossReversed: true,
        },
        box,
      )
    case BlockKind.wifTreadling:
      return drawStripChart(
        pdf,
        {
          longCount: chart.picks,
          crossCount: chart.rightCount,
          marks: chart.rightMarks,
          isLongDown: true,
          isLongReversed: false,
          isCrossReversed: false,
        },
        box,
      )
  }
}
