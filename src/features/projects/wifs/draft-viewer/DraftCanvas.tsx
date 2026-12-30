import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../../../components/button/Button'
import {
  type ChartLayout,
  type ChartPlace,
  findPlace,
  getFittingCellSize,
  getLayout,
  limitCellSize,
  movePoint,
  normalCellSize,
  roundCellSize,
} from '../../../../services/wif/chart/chartLayout'
import type { DraftChart } from '../../../../services/wif/chart/draftChart'
import { type ChartColors, makeChartDrawer } from '../../../../services/wif/chart/drawChart'
import styles from './DraftViewer.module.css'

/** How much one press of a zoom button changes the size. */
const zoomStep = 0.25

const readColors = (): ChartColors => {
  const style = getComputedStyle(document.documentElement)
  return {
    ink: style.getPropertyValue('--color-ink'),
    inkMuted: style.getPropertyValue('--color-ink-muted'),
    lines: style.getPropertyValue('--color-fiber'),
    background: style.getPropertyValue('--color-paper-raised'),
    highlight: style.getPropertyValue('--color-highlight'),
    font: style.getPropertyValue('--font-metadata'),
  }
}

const describeNumbers = (name: string, numbers: number[]) =>
  numbers.length > 0 && `${name}${numbers.length > 1 ? 's' : ''} ${numbers.join(', ')}`

const describePlace = ({ end, pick, shafts, treadles }: ChartPlace) =>
  [
    end !== null && `End ${end}`,
    pick !== null && `Pick ${pick}`,
    describeNumbers('Shaft', shafts),
    describeNumbers('Treadle', treadles),
  ]
    .filter(Boolean)
    .join(' · ')

/** Draws a draft that can be scrolled, dragged and zoomed, and highlights what the pointer is over. */
export const DraftCanvas = ({
  chart,
  children,
}: {
  chart: DraftChart
  /** More controls, before the zoom buttons. */
  children?: ReactNode
}) => {
  const scrollerReference = useRef<HTMLDivElement>(null)
  const canvasReference = useRef<HTMLCanvasElement>(null)
  const [viewSize, setViewSize] = useState({ width: 0, height: 0 })
  const [wantedCellSize, setWantedCellSize] = useState(normalCellSize)
  const [place, setPlace] = useState<ChartPlace | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  /** The point that stays where it is while zooming, in pixels from the corner of the visible part. */
  const zoomPoint = useRef<{ left: number; top: number }>(null)
  const dragStart = useRef({ left: 0, top: 0 })

  const pixelRatio = window.devicePixelRatio
  const fittingCellSize = getFittingCellSize(chart, viewSize.width, pixelRatio)
  const limitedCellSize = limitCellSize(wantedCellSize, fittingCellSize)
  const cellSize = roundCellSize(limitedCellSize, pixelRatio)
  const layout = useMemo(() => getLayout(chart, cellSize), [chart, cellSize])
  /** Null until the first drawing. */
  const drawnLayout = useRef<ChartLayout>(null)
  const drawChart = useMemo(() => makeChartDrawer(chart, readColors()), [chart])

  useLayoutEffect(() => {
    const scroller = scrollerReference.current!
    const measure = () =>
      setViewSize({ width: scroller.clientWidth, height: scroller.clientHeight })
    const observer = new ResizeObserver(measure)
    observer.observe(scroller)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    const scroller = scrollerReference.current!
    // A dialog has no size until it opens, which is after this first runs.
    if (viewSize.width === 0) return
    const before = drawnLayout.current
    drawnLayout.current = layout
    if (!before) {
      // Starts where the four parts meet, because end 1 and pick 1 are there.
      scroller.scrollLeft = layout.rightLeft - viewSize.width * 0.65
    } else if (before.cellSize !== layout.cellSize) {
      const { left, top } = zoomPoint.current ?? {
        left: scroller.clientWidth / 2,
        top: scroller.clientHeight / 2,
      }
      const moved = movePoint(
        { left: scroller.scrollLeft + left, top: scroller.scrollTop + top },
        before,
        layout,
      )
      scroller.scrollLeft = moved.left - left
      scroller.scrollTop = moved.top - top
    }
    zoomPoint.current = null

    const draw = () =>
      drawChart(
        canvasReference.current!,
        layout,
        { left: scroller.scrollLeft, top: scroller.scrollTop, ...viewSize },
        place,
        pixelRatio,
      )
    draw()
    scroller.addEventListener('scroll', draw)
    return () => scroller.removeEventListener('scroll', draw)
  }, [drawChart, layout, viewSize, place, pixelRatio])

  // Browsers report a pinch on a trackpad as a wheel with Ctrl pressed. React cannot stop the browser from
  // zooming the whole page, so this listens by itself.
  useEffect(() => {
    const scroller = scrollerReference.current!
    const zoomByWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return
      event.preventDefault()
      const { left, top } = scroller.getBoundingClientRect()
      zoomPoint.current = { left: event.clientX - left, top: event.clientY - top }
      // A turn of a mouse wheel counts for much more than one step of a pinch.
      const change = Math.max(-0.2, Math.min(0.2, -event.deltaY * 0.01))
      setWantedCellSize((size) => limitCellSize(size * (1 + change), fittingCellSize))
    }
    scroller.addEventListener('wheel', zoomByWheel, { passive: false })
    return () => scroller.removeEventListener('wheel', zoomByWheel)
  }, [fittingCellSize])

  // Before rounding to whole pixels, so that the buttons go in even steps.
  const zoom = limitedCellSize / normalCellSize
  const zoomTo = (newZoom: number) => setWantedCellSize(newZoom * normalCellSize)

  const findPlaceAt = (event: { clientX: number; clientY: number }) => {
    const scroller = scrollerReference.current!
    const { left, top } = canvasReference.current!.getBoundingClientRect()
    return findPlace(
      chart,
      layout,
      event.clientX - left + scroller.scrollLeft,
      event.clientY - top + scroller.scrollTop,
    )
  }

  return (
    <>
      <div className={styles.controls}>
        {children}
        <div className={styles.place}>{place && describePlace(place)}</div>
        <div className={styles.zoom}>
          <Button variant="chip" aria-label="Zoom out" onClick={() => zoomTo(zoom - zoomStep)}>
            −
          </Button>
          <output aria-label="Zoom">{Math.round(zoom * 100)}%</output>
          <Button variant="chip" aria-label="Zoom in" onClick={() => zoomTo(zoom + zoomStep)}>
            +
          </Button>
          <Button variant="chip" onClick={() => setWantedCellSize(fittingCellSize)}>
            Fit width
          </Button>
        </div>
      </div>
      <div
        ref={scrollerReference}
        className={isDragging ? `${styles.scroller} ${styles.dragging}` : styles.scroller}
        role="region"
        aria-label="Draft"
        // So that the arrow keys can scroll it.
        tabIndex={0}
        onPointerDown={(event) => {
          // A finger scrolls by itself.
          if (event.pointerType === 'touch' || event.button !== 0) return
          // The scroll bars are not part of the canvas, and must keep working.
          if (event.target === event.currentTarget) return
          const scroller = event.currentTarget
          dragStart.current = {
            left: event.clientX + scroller.scrollLeft,
            top: event.clientY + scroller.scrollTop,
          }
          scroller.setPointerCapture(event.pointerId)
          setIsDragging(true)
        }}
        onPointerMove={(event) => {
          if (isDragging) {
            event.currentTarget.scrollLeft = dragStart.current.left - event.clientX
            event.currentTarget.scrollTop = dragStart.current.top - event.clientY
            return
          }
          const newPlace = findPlaceAt(event)
          if (JSON.stringify(newPlace) !== JSON.stringify(place)) setPlace(newPlace)
        }}
        onLostPointerCapture={() => setIsDragging(false)}
        onPointerLeave={() => setPlace(null)}
      >
        <div style={{ width: layout.width, height: layout.height }}>
          <canvas
            ref={canvasReference}
            className={styles.canvas}
            style={viewSize}
            role="img"
            aria-label="Threading, tie-up, treadling and cloth"
          />
        </div>
      </div>
    </>
  )
}
