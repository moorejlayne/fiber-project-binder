import { type ReactNode, useId, useLayoutEffect, useRef } from 'react'
import styles from './Dialog.module.css'
import { fitAboveKeyboard } from './fitAboveKeyboard'
import { holdPageStill } from './holdPageStill'

/** A box over the page that must be answered before going on. Open for as long as it is rendered. */
export const Dialog = ({
  title,
  layout = 'question',
  onClose,
  actions,
  children,
}: {
  title: string
  /**
   * A picture has its title below it, as a caption, and sets the width of the box. A window fills most of
   * the screen, and its content is a column in which one part can take the height that is left. A narrow
   * one is as wide as is easy to read.
   */
  layout?: 'question' | 'picture' | 'window' | 'narrowWindow'
  /** Called when Escape is pressed or the background is clicked. */
  onClose: () => void
  /** The buttons along the bottom, or at the top right of a window. */
  actions: ReactNode
  children: ReactNode
}) => {
  const dialogReference = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const pressStartedOnBackground = useRef(false)

  useLayoutEffect(() => {
    const dialog = dialogReference.current
    if (!dialog) return
    dialog.showModal()
    const stopFitting = fitAboveKeyboard(dialog)
    const releasePage = holdPageStill(dialog)
    return () => {
      stopFitting()
      releasePage()
      // Closed before it is removed, or the browser would not return the focus to where it was.
      dialog.close()
    }
  }, [])

  const isWindow = layout === 'window' || layout === 'narrowWindow'
  const heading = <h2 id={titleId}>{title}</h2>
  const buttons = <div className={styles.actions}>{actions}</div>

  return (
    <dialog
      ref={dialogReference}
      className={`${styles.dialog} ${isWindow ? styles.window : ''} ${styles[layout]}`}
      aria-labelledby={titleId}
      // The browser sends this when Escape is pressed. It would close the box without telling React.
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // The content fills the box, so only the background counts as the dialog element itself. The
      // press must start there too, or selecting text and letting go outside would close the box.
      onMouseDown={(event) => {
        pressStartedOnBackground.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && pressStartedOnBackground.current) onClose()
      }}
    >
      <div className={styles.content}>
        {isWindow ? (
          <>
            <div className={styles.header}>
              {heading}
              {buttons}
            </div>
            {children}
          </>
        ) : (
          <>
            {heading}
            {children}
            {buttons}
          </>
        )}
      </div>
    </dialog>
  )
}
