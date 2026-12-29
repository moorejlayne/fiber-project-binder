import { type ComponentProps, type ReactNode, useState } from 'react'
import { Link } from 'react-router'
import { Dialog } from '../dialog/Dialog'
import styles from './Button.module.css'

/**
 * - primary: filled, for the main action on a page
 * - secondary: outlined, for other actions
 * - tertiary: looks like a link, for minor actions
 * - warning: outlined in red, for anything that permanently removes something
 */
type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'warning'

type Confirmation = {
  title: string
  message: ReactNode
  /** Shown if onConfirm fails. The question stays open, to try again or cancel. */
  failureMessage: string
  onConfirm: () => Promise<unknown>
}

type SharedProperties = {
  variant?: ButtonVariant
  /** True while the action runs. The button cannot be pressed again until it finishes. */
  isBusy?: boolean
  /** Replaces the label while busy, such as "Saving…". */
  busyLabel?: string
}

/** Everything a normal button accepts, such as ref, disabled and aria-label. */
type NativeProperties = Omit<ComponentProps<'button'>, 'className' | 'onClick'>

type ButtonProperties = SharedProperties &
  NativeProperties &
  (
    | { onClick?: ComponentProps<'button'>['onClick']; confirmation?: never }
    /** Asks first, and acts only if the answer is yes. */
    | { onClick?: never; confirmation: Confirmation }
  )

/** Every button in the app. For a link that looks like a button, use ButtonLink. */
export const Button = ({
  variant = 'secondary',
  isBusy = false,
  busyLabel,
  confirmation,
  onClick,
  disabled,
  children,
  ...nativeProperties
}: ButtonProperties) => {
  const [isConfirming, setIsConfirming] = useState(false)

  return (
    <>
      <button
        type="button"
        {...nativeProperties}
        className={styles[variant]}
        disabled={disabled || isBusy}
        onClick={confirmation ? () => setIsConfirming(true) : onClick}
      >
        {isBusy && busyLabel ? busyLabel : children}
      </button>
      {confirmation && isConfirming && (
        <ConfirmationDialog
          {...confirmation}
          variant={variant}
          busyLabel={busyLabel}
          confirmLabel={children}
          onClose={() => setIsConfirming(false)}
        />
      )}
    </>
  )
}

const ConfirmationDialog = ({
  title,
  message,
  failureMessage,
  onConfirm,
  variant,
  busyLabel,
  confirmLabel,
  onClose,
}: Confirmation & {
  variant: ButtonVariant
  busyLabel?: string
  confirmLabel: ReactNode
  onClose: () => void
}) => {
  const [isBusy, setIsBusy] = useState(false)
  const [hasFailed, setHasFailed] = useState(false)

  const confirm = async () => {
    setIsBusy(true)
    setHasFailed(false)
    try {
      await onConfirm()
      onClose()
    } catch {
      setHasFailed(true)
      setIsBusy(false)
    }
  }

  return (
    <Dialog
      title={title}
      onClose={() => {
        if (!isBusy) onClose()
      }}
      actions={
        <>
          <Button disabled={isBusy} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={variant}
            isBusy={isBusy}
            busyLabel={busyLabel}
            onClick={() => void confirm()}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p>{message}</p>
      {hasFailed && <p role="alert">{failureMessage}</p>}
    </Dialog>
  )
}

/** A link to another page that looks like a button. */
export const ButtonLink = ({
  variant = 'secondary',
  ...linkProperties
}: { variant?: ButtonVariant } & Omit<ComponentProps<typeof Link>, 'className'>) => (
  <Link {...linkProperties} className={styles[variant]} />
)
