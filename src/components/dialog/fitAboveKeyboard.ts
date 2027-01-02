import { showField } from '../form/focusField'

/**
 * Keeps a dialog in the part of the screen that a phone's keyboard leaves free. Without this, the keyboard
 * covers part of it, and the dialog does not know that it has to scroll. Returns a function that stops it.
 */
export const fitAboveKeyboard = (dialog: HTMLDialogElement) => {
  const visibleArea = window.visualViewport
  if (!visibleArea) return () => undefined

  const fit = () => {
    // Zooming in with two fingers also makes this area smaller, but then the dialog should stay.
    const isCovered = visibleArea.scale < 1.01 && visibleArea.height < window.innerHeight - 1
    dialog.toggleAttribute('data-above-keyboard', isCovered)
    dialog.style.setProperty('--visible-top', `${visibleArea.offsetTop}px`)
    dialog.style.setProperty('--visible-height', `${visibleArea.height}px`)
    return isCovered
  }

  const fitAndShowField = () => {
    const field = document.activeElement
    if (!fit() || !field?.matches('input, select, textarea') || !dialog.contains(field)) return
    // The keyboard opens after the focus has moved, so only now is there something to scroll.
    showField(field, field.matches(':user-invalid') ? 'start' : 'nearest')
  }

  fit()
  visibleArea.addEventListener('resize', fitAndShowField)
  visibleArea.addEventListener('scroll', fit)
  return () => {
    visibleArea.removeEventListener('resize', fitAndShowField)
    visibleArea.removeEventListener('scroll', fit)
  }
}
