import { type ReactNode, useEffect, useId, useRef } from 'react'
import styles from './Dialog.module.css'

/** A box over the page that must be answered before going on. Open for as long as it is rendered. */
export const Dialog = ({
  title,
  onClose,
  actions,
  children,
}: {
  title: string
  /** Called when Escape is pressed or the background is clicked. */
  onClose: () => void
  /** The buttons along the bottom. */
  actions: ReactNode
  children: ReactNode
}) => {
  const dialogReference = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const pressStartedOnBackground = useRef(false)

  useEffect(() => {
    const dialog = dialogReference.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={dialogReference}
      className={styles.dialog}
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
        <h2 id={titleId}>{title}</h2>
        {children}
        <div className={styles.actions}>{actions}</div>
      </div>
    </dialog>
  )
}
