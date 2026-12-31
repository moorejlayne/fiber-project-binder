import {
  type ComponentProps,
  type PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
} from 'react'
import styles from './ScrollableTextArea.module.css'

const smallestThumbHeight = 20

/**
 * Several lines of text, with a scrollbar thumb whenever there is more than fits. The thumb is our own,
 * because Firefox on a Mac hides the browser's one and has no style to change that.
 */
export const ScrollableTextArea = ({
  returnsToTop = false,
  className,
  value,
  autoFocus = false,
  ...textAreaProperties
}: Omit<ComponentProps<'textarea'>, 'ref'> & {
  /** Shows the start of the text again when someone leaves the field. */
  returnsToTop?: boolean
}) => {
  const boxReference = useRef<HTMLTextAreaElement>(null)
  const thumbReference = useRef<HTMLSpanElement>(null)
  const hasBeenLeft = useRef(false)

  const placeThumb = useCallback(() => {
    const box = boxReference.current
    const thumb = thumbReference.current
    if (!box || !thumb) return
    const { clientHeight, scrollHeight, scrollTop } = box
    // Browsers round these heights, so one pixel is not more text.
    thumb.hidden = scrollHeight <= clientHeight + 1
    const thumbHeight = Math.max(smallestThumbHeight, clientHeight ** 2 / scrollHeight)
    const scrolledPart = scrollTop / Math.max(1, scrollHeight - clientHeight)
    thumb.style.height = `${thumbHeight}px`
    thumb.style.top = `${scrolledPart * (clientHeight - thumbHeight)}px`
  }, [])

  useLayoutEffect(placeThumb, [placeThumb, value])

  // React would do this before a dialog that the box is in has opened, which is too early.
  useEffect(() => {
    if (autoFocus) boxReference.current?.focus()
  }, [autoFocus])

  // The width decides how many lines the text needs.
  useEffect(() => {
    const observer = new ResizeObserver(placeThumb)
    if (boxReference.current) observer.observe(boxReference.current)
    return () => observer.disconnect()
  }, [placeThumb])

  const drag = (event: PointerEvent<HTMLSpanElement>) => {
    const box = boxReference.current
    const thumb = event.currentTarget
    if (!box || !thumb.hasPointerCapture(event.pointerId)) return
    const pixelsPerThumbPixel =
      (box.scrollHeight - box.clientHeight) / (box.clientHeight - thumb.offsetHeight)
    box.scrollTop += event.movementY * pixelsPerThumbPixel
  }

  const startUsing = () => {
    hasBeenLeft.current = false
  }

  return (
    <span className={styles.frame}>
      <textarea
        {...textAreaProperties}
        ref={boxReference}
        value={value}
        className={`${className ?? ''} ${styles.box}`}
        onFocus={startUsing}
        onPointerMove={startUsing}
        onBlur={(event) => {
          if (!returnsToTop) return
          hasBeenLeft.current = true
          event.target.scrollTop = 0
        }}
        onScroll={(event) => {
          // A trackpad's scrolling can glide on after the field is left.
          if (hasBeenLeft.current) event.currentTarget.scrollTop = 0
          placeThumb()
        }}
      />
      <span
        ref={thumbReference}
        className={styles.thumb}
        aria-hidden="true"
        hidden
        // Keeps the cursor in the text.
        onMouseDown={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          startUsing()
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={drag}
        // The label would otherwise move the cursor to the field.
        onClick={(event) => event.preventDefault()}
      />
    </span>
  )
}
