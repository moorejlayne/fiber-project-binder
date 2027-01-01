/** Moves someone to a field they have to correct. Also scrolls back to it if it already has the focus. */
export const focusField = (field: HTMLElement) => {
  field.focus({ preventScroll: true })
  // The middle leaves room for the browser's message, and for a phone's keyboard.
  field.scrollIntoView({ block: 'center' })
}
