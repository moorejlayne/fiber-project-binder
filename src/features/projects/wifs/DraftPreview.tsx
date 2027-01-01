import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { notSavedText } from '../../../components/layout/messages/notSavedText'
import { PictureFrame } from '../../../components/picture/PictureFrame'
import { drawDrawdownPreview, drawTieUpPreview } from '../../../services/wif/drawPreview'
import type { Draft } from '../../../services/wif/parseWif'
import { draftQuery } from '../api/wifs/wifQueries'
import styles from './DraftPreview.module.css'

type DrawPreview = typeof drawDrawdownPreview

/** Sharp on the widest card, also on a high-resolution screen. */
const drawdownWidth = 500
const tieUpWidth = 100

/** A small picture of a draft's cloth, with its tie-up beside it if asked for. */
export const DraftPreview = ({
  wifId,
  description,
  hasTieUp = false,
}: {
  wifId: string
  /** What screen readers read. Blank if the picture adds nothing to the text beside it. */
  description: string
  hasTieUp?: boolean
}) => {
  const { data: draft, isLoadingError, isPaused } = useQuery(draftQuery(wifId))
  const canDrawCloth = draft && draft.ends > 0 && draft.picks > 0
  const canDrawTieUp = hasTieUp && draft && draft.treadles > 0 && draft.shafts > 0

  return (
    <span className={styles.preview}>
      <PictureFrame>
        {isLoadingError && <span role="alert">The draft could not be loaded.</span>}
        {!draft && isPaused && <span>{notSavedText}</span>}
        {canDrawCloth && (
          <PreviewCanvas
            draft={draft}
            draw={drawDrawdownPreview}
            width={drawdownWidth}
            description={description}
          />
        )}
        {draft && !canDrawCloth && <span>This file has no cloth to draw.</span>}
      </PictureFrame>
      {canDrawTieUp && (
        <span className={styles.tieUp}>
          <PreviewCanvas draft={draft} draw={drawTieUpPreview} width={tieUpWidth} description="" />
        </span>
      )}
    </span>
  )
}

const PreviewCanvas = ({
  draft,
  draw,
  width,
  description,
}: {
  draft: Draft
  draw: DrawPreview
  /** About how many pixels wide to draw it. */
  width: number
  description: string
}) => {
  const canvasReference = useRef<HTMLCanvasElement>(null)
  useEffect(() => draw(canvasReference.current!, draft, width), [draft, draw, width])
  return (
    <canvas
      ref={canvasReference}
      className={styles.canvas}
      {...(description ? { role: 'img', 'aria-label': description } : { 'aria-hidden': true })}
    />
  )
}
