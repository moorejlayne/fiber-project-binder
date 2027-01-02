/** Shows a field together with its label, as far as what it is in can scroll. */
export const showField = (field: Element, position: 'start' | 'nearest') =>
  (field.closest('label') ?? field).scrollIntoView({ block: position })

/** Moves someone to a field they have to correct, at the top of what they see. Also works if it already has the focus. */
export const focusField = (field: HTMLElement) => {
  field.focus()
  showField(field, 'start')
}
