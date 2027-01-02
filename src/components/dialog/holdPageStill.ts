/** Dragging the end of a selection is also moving a finger. */
const hasSelectedText = (target: EventTarget | null) =>
  (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) &&
  target === document.activeElement &&
  target.selectionStart !== target.selectionEnd

const canScrollBy = (element: Element, movedRight: number, movedDown: number) => {
  const { overflowX, overflowY } = getComputedStyle(element)
  const canMove = (overflow: string, moved: number, scrolled: number, hidden: number) =>
    /auto|scroll/.test(overflow) && (moved > 0 ? scrolled > 0 : moved < 0 && scrolled < hidden - 1)
  return (
    canMove(overflowY, movedDown, element.scrollTop, element.scrollHeight - element.clientHeight) ||
    canMove(overflowX, movedRight, element.scrollLeft, element.scrollWidth - element.clientWidth)
  )
}

/**
 * Keeps the page behind a dialog where it is. On iPhones, a finger on the dialog moves it while the keyboard is open,
 * even if the page has overflow: hidden, whenever nothing under the finger can scroll that way.
 * overscroll-behavior does not prevent it there: https://bugs.webkit.org/show_bug.cgi?id=243452
 * Returns a function that stops it.
 */
export const holdPageStill = (dialog: HTMLDialogElement) => {
  const { scrollX, scrollY } = window
  let startX = 0
  let startY = 0

  const start = ({ touches }: TouchEvent) => {
    if (touches.length !== 1) return
    startX = touches[0]!.clientX
    startY = touches[0]!.clientY
  }

  const move = (event: TouchEvent) => {
    // Two fingers zoom, and one moves around what is zoomed in on.
    if (event.touches.length !== 1 || (window.visualViewport?.scale ?? 1) > 1.01) return
    if (hasSelectedText(event.target)) return
    const { clientX, clientY } = event.touches[0]!
    const { left, right, top, bottom } = dialog.getBoundingClientRect()
    const isOnDialog = startX >= left && startX <= right && startY >= top && startY <= bottom
    let element = isOnDialog ? (event.target as Element) : null
    while (element && dialog.contains(element)) {
      if (canScrollBy(element, clientX - startX, clientY - startY)) return
      element = element.parentElement
    }
    if (event.cancelable) event.preventDefault()
  }

  // Browsers can also scroll the page to show a focused field in the dialog.
  const scrollBack = () => window.scrollTo(scrollX, scrollY)

  // React's own touch listeners cannot prevent scrolling.
  dialog.addEventListener('touchstart', start, { passive: true })
  dialog.addEventListener('touchmove', move, { passive: false })
  window.addEventListener('scroll', scrollBack)
  return () => {
    dialog.removeEventListener('touchstart', start)
    dialog.removeEventListener('touchmove', move)
    window.removeEventListener('scroll', scrollBack)
  }
}
