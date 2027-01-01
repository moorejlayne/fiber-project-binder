import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { makeCanvasPdf } from '../../../../services/pdf/canvasChart'
import { draftQuery } from '../../api/wifs/wifQueries'
import type { WifBlock } from '../content/contentTree'
import { getChartSize } from '../file/drawBlock'
import { drawDraft } from '../file/drawDraft'
import type { PageFormat } from '../layout/pageFormats'
import type { Placement } from '../layout/pdfLayout'
import styles from './BlockPreview.module.css'

/** Sharp at the size of a page on the screen. */
const pixelsPerPoint = 2

/** A threading, treadling or tie-up, in the same strips as on paper. */
export const ChartPreview = ({
  block,
  format,
  placement: { columns, rows, isRotated = false },
}: {
  block: WifBlock
  format: PageFormat
  placement: Placement
}) => {
  const canvasReference = useRef<HTMLCanvasElement>(null)
  const { data: draft, isError } = useQuery(draftQuery(block.wif.id))
  const { width, height } = getChartSize(format, { columns, rows })

  useEffect(() => {
    if (!draft) return
    const canvas = canvasReference.current!
    // This also clears it.
    canvas.width = width * pixelsPerPoint
    canvas.height = height * pixelsPerPoint
    const context = canvas.getContext('2d')!
    context.scale(pixelsPerPoint, pixelsPerPoint)
    drawDraft(makeCanvasPdf(context), block, draft, { left: 0, top: 0, width, height }, isRotated)
  }, [draft, block, width, height, isRotated])

  if (isError) return <span role="alert">The draft could not be loaded.</span>
  return <canvas ref={canvasReference} className={styles.chart} aria-hidden="true" />
}
