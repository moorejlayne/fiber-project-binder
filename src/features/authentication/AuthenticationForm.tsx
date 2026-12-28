import { type ReactNode, useState } from 'react'
import buttonStyles from '../../components/button/Button.module.css'
import styles from './AuthenticationForm.module.css'

/** The page around every login form: heading, fields, submit button and error message. */
export const AuthenticationForm = ({
  heading,
  submitLabel,
  submittingLabel,
  initialMessage = '',
  onSubmit,
  footer,
  children,
}: {
  heading: string
  submitLabel: string
  submittingLabel: string
  initialMessage?: string
  /** Returns the message to show if it failed. */
  onSubmit: (form: FormData) => Promise<string | undefined>
  footer?: ReactNode
  /** The fields. */
  children: ReactNode
}) => {
  const [message, setMessage] = useState(initialMessage)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const submit = async (form: FormData) => {
    setIsSubmitting(true)
    setMessage('')
    const failure = await onSubmit(form)
    setIsSubmitting(false)
    if (failure) setMessage(failure)
  }

  return (
    <AuthenticationPage heading={heading}>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          void submit(new FormData(event.currentTarget))
        }}
      >
        {children}
        <button
          type="submit"
          disabled={isSubmitting}
          className={`${buttonStyles.button} ${buttonStyles.primary}`}
        >
          {isSubmitting ? submittingLabel : submitLabel}
        </button>
        {message && (
          <p role="alert" className={styles.error}>
            {message}
          </p>
        )}
        {footer}
      </form>
    </AuthenticationPage>
  )
}

export const AuthenticationPage = ({
  heading,
  children,
}: {
  heading: string
  children: ReactNode
}) => (
  <main className={styles.page}>
    <title>{`${heading} · Fiber Project Binder`}</title>
    <p className={styles.appName}>Fiber Project Binder</p>
    <h1>{heading}</h1>
    {children}
  </main>
)

export const AuthenticationField = ({
  label,
  ...inputProperties
}: {
  label: string
  name: string
  type: 'email' | 'password'
  autoComplete: 'username' | 'current-password' | 'new-password'
}) => (
  <label className={styles.field}>
    {label}
    <input {...inputProperties} required />
  </label>
)

/** A button that looks like a link, for moving between the login forms. */
export const AuthenticationLinkButton = ({
  onClick,
  children,
}: {
  onClick: () => void
  children: ReactNode
}) => (
  <button type="button" className={styles.linkButton} onClick={onClick}>
    {children}
  </button>
)
