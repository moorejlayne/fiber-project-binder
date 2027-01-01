import type { ReactNode } from 'react'
import { focusField } from './focusField'

/**
 * Every form in the app. Submitting it while fields are missing or invalid moves to the topmost of them
 * instead, and the browser says what is wrong there.
 */
export const Form = ({
  id,
  className,
  onSubmit,
  children,
}: {
  /** For the form attribute of a button outside of it. */
  id?: string
  className?: string
  onSubmit: (form: FormData) => void
  children: ReactNode
}) => (
  <form
    id={id}
    className={className}
    onSubmit={(event) => {
      event.preventDefault()
      onSubmit(new FormData(event.currentTarget))
    }}
    // Each invalid field gets this event, which does not bubble. Browsers focus the first one themselves,
    // but each decides for itself how far to scroll.
    onInvalidCapture={(event) => {
      const topmostField = event.currentTarget.querySelector<HTMLElement>(
        ':is(input, select, textarea):invalid',
      )
      if (topmostField && event.target === topmostField) focusField(topmostField)
    }}
  >
    {children}
  </form>
)
