import { type ComponentProps, type ReactNode, useState } from 'react'
import { Link } from 'react-router'
import { useIsOnline } from '../../services/connection/useIsOnline'
import { Dialog } from '../dialog/Dialog'
import styles from './Button.module.css'

/**
 * - primary: filled, for the main action on a page
 * - secondary: outlined, for other actions
 * - tertiary: looks like a link, for minor actions
 * - warning: outlined in red, for anything that removes something. Asks first if that is permanent
 * - handle: a grip to drag something by
 * - chip: small and round, for a choice that stays pressed
 * - heading: looks like the title it is in, for showing and hiding what follows
 * - picture: only the picture in it, to see it larger
 * - text: only the text in it, to open the rest of it
 * - choice: looks like a card, to pick one of many
 * - tile: fills its place in a grid with a dashed outline, for adding a card there
 */
type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'warning'
  | 'handle'
  | 'chip'
  | 'heading'
  | 'picture'
  | 'text'
  | 'choice'
  | 'tile'

type Confirmation = {
  title: string
  message: ReactNode
  /** For the button that says yes, if it needs another label than the one that asks. */
  confirmLabel?: string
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
  /**
   * Whether it changes what is stored, which needs a connection. The button is disabled without one.
   * Warnings and tiles do, unless this is false.
   */
  changesData?: boolean
}

/** Everything a normal button accepts, such as ref, disabled and aria-label. */
type NativeProperties = Omit<ComponentProps<'button'>, 'className' | 'onClick'>

/** Shows only the icon. The label is still a tooltip, and what screen readers read. */
type IconProperties = { icon: ReactNode; children: string } | { icon?: never }

type ButtonProperties = SharedProperties &
  NativeProperties &
  IconProperties &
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
  changesData = variant === 'warning' || variant === 'tile',
  confirmation,
  onClick,
  disabled,
  icon,
  children,
  ...nativeProperties
}: ButtonProperties) => {
  const isOnline = useIsOnline()
  const [isConfirming, setIsConfirming] = useState(false)

  return (
    <>
      <button
        type="button"
        {...(icon && { title: children as string, 'aria-label': children as string })}
        {...nativeProperties}
        className={icon ? `${styles[variant]} ${styles.icon}` : styles[variant]}
        disabled={disabled || isBusy || (changesData && !isOnline)}
        onClick={confirmation ? () => setIsConfirming(true) : onClick}
      >
        {icon ?? (isBusy && busyLabel ? busyLabel : children)}
      </button>
      {confirmation && isConfirming && (
        <ConfirmationDialog
          confirmLabel={children}
          {...confirmation}
          busyLabel={busyLabel}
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
  busyLabel,
  confirmLabel,
  onClose,
}: Omit<Confirmation, 'confirmLabel'> & {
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
            variant="warning"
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
