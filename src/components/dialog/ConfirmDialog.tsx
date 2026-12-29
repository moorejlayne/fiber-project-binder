import { type ReactNode, useEffect, useId, useRef } from 'react'
import buttonStyles from '../button/Button.module.css'
import styles from './ConfirmDialog.module.css'

/** Asks before doing something that cannot be undone. Shown for as long as it is rendered. */
export const ConfirmDialog = ({
  title,
  confirmLabel,
  isBusy,
  errorMessage,
  onConfirm,
  onCancel,
  children,
}: {
  title: string
  confirmLabel: string
  /** True while the confirmed action runs. The dialog cannot be closed until it finishes. */
  isBusy: boolean
  errorMessage?: string
  onConfirm: () => void
  onCancel: () => void
  children: ReactNode
}) => {
  const dialogReference = useRef<HTMLDialogElement>(null)
  const titleId = useId()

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
      // The browser sends this when Escape is pressed.
      onCancel={(event) => {
        event.preventDefault()
        if (!isBusy) onCancel()
      }}
    >
      <h2 id={titleId}>{title}</h2>
      <p>{children}</p>
      {errorMessage && <p role="alert">{errorMessage}</p>}
      <div className={styles.actions}>
        <button type="button" className={buttonStyles.button} disabled={isBusy} onClick={onCancel}>
          Cancel
        </button>
        <button
          type="button"
          className={`${buttonStyles.button} ${buttonStyles.primary}`}
          disabled={isBusy}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
