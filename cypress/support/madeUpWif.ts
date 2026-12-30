/** The text of a small made-up WIF file. Real ones stay out of this public repository. */
export const makeWif = (...sections: string[]) =>
  ['[WIF]\nVersion=1.1\nSource Program=Made up', ...sections].join('\n\n')

const listNumbers = (lines: (number | string)[]) =>
  lines.map((line, index) => `${index + 1}=${line}`).join('\n')

/** A section with one numbered line for each value, such as makeSection('THREADING', [1, 2, '3,4']). */
export const makeSection = (name: string, lines: (number | string)[]) =>
  `[${name}]\n${listNumbers(lines)}`

export const redAndBlue = '[COLOR PALETTE]\nRange=0,255\n\n[COLOR TABLE]\n1=255,0,0\n2=0,0,255'

/** Four ends on three shafts and three picks on two treadles, with a red warp and a blue weft. */
export const twillWif = makeWif(
  '[WEAVING]\nRising Shed=true\nShafts=3\nTreadles=2',
  '[WARP]\nThreads=4\nColor=1',
  '[WEFT]\nThreads=3\nColor=2',
  redAndBlue,
  makeSection('THREADING', [1, 2, 3, 2]),
  makeSection('TIEUP', ['1,2', 3]),
  makeSection('TREADLING', [1, 2, '1,2']),
)

/** Two ends and two picks of plain weave, as a liftplan. */
export const liftplanWif = makeWif(
  '[WEAVING]\nRising Shed=true\nShafts=2\nTreadles=2',
  '[WARP]\nThreads=2\nColor=1',
  '[WEFT]\nThreads=2\nColor=2',
  redAndBlue,
  makeSection('THREADING', [1, 2]),
  makeSection('LIFTPLAN', [1, 2]),
)
