/**
 * The text to keep after an edit that may have made the text longer than some number of lines: as
 * much of the added text as fits, like maxlength does for characters. Removing text is always allowed,
 * since a narrow window can make text too long that once fitted. Leaves the box showing the kept text.
 */
export const fitToLines = (box: HTMLTextAreaElement, previousText: string, lineCount: number) => {
  // Not the height of the box, which a page may limit to fewer lines and let scroll.
  const { lineHeight, paddingTop, paddingBottom } = getComputedStyle(box)
  const heightLimit =
    lineCount * parseFloat(lineHeight) + parseFloat(paddingTop) + parseFloat(paddingBottom)
  // Browsers round scrollHeight to a whole pixel.
  const isTooTall = () => box.scrollHeight > heightLimit + 1
  if (!isTooTall()) return box.value

  const editedText = box.value
  const textAfter = editedText.slice(box.selectionEnd)
  const previousEnd = previousText.length - textAfter.length
  let start = 0
  while (
    start < Math.min(box.selectionEnd, previousEnd) &&
    editedText[start] === previousText[start]
  ) {
    start += 1
  }
  const textBefore = editedText.slice(0, start)
  const addedText = editedText.slice(start, box.selectionEnd)
  if (addedText === '') return editedText

  const show = (text: string, cursor: number) => {
    box.value = text
    box.setSelectionRange(cursor, cursor)
  }
  const showAdded = (length: number) =>
    show(textBefore + addedText.slice(0, length) + textAfter, start + length)

  let fittingLength = 0
  let tooLongLength = addedText.length
  while (tooLongLength - fittingLength > 1) {
    const length = Math.floor((fittingLength + tooLongLength) / 2)
    showAdded(length)
    if (isTooTall()) tooLongLength = length
    else fittingLength = length
  }
  // When nothing fits, text that was selected stays rather than being replaced by nothing.
  if (fittingLength === 0) show(previousText, previousEnd)
  else showAdded(fittingLength)
  return box.value
}
