/** The sizes of paper. Each has a grid that its blocks are placed on. */
export const PageFormat = { letter: 'letter', a5: 'a5' } as const
export type PageFormat = keyof typeof PageFormat

export type BlockSize = { columns: number; rows: number }

/** Width and height are in points, 72 to an inch, as in a PDF. */
export const pageSizes: Record<PageFormat, BlockSize & { width: number; height: number }> = {
  [PageFormat.letter]: { columns: 3, rows: 4, width: 612, height: 792 },
  [PageFormat.a5]: { columns: 2, rows: 3, width: 419.53, height: 595.28 },
}

export const pageFormatLabels: Record<PageFormat, string> = {
  [PageFormat.letter]: 'Letter',
  [PageFormat.a5]: 'A5',
}

/** What a block shows. */
export const BlockKind = {
  metadata: 'metadata',
  calculations: 'calculations',
  finishing: 'finishing',
  note: 'note',
  image: 'image',
  palette: 'palette',
  yarn: 'yarn',
  dye: 'dye',
  step: 'step',
  wifPreview: 'wifPreview',
  wifThreading: 'wifThreading',
  wifTreadling: 'wifTreadling',
  wifTieUp: 'wifTieUp',
  wifDrawdown: 'wifDrawdown',
} as const
export type BlockKind = keyof typeof BlockKind

const oneCell = { columns: 1, rows: 1 }
const twoByTwo = { columns: 2, rows: 2 }
const twoByThree = { columns: 2, rows: 3 }
const threeByTwo = { columns: 3, rows: 2 }

const sharedSizes = {
  [BlockKind.finishing]: oneCell,
  [BlockKind.note]: oneCell,
  [BlockKind.palette]: oneCell,
  [BlockKind.yarn]: oneCell,
  [BlockKind.dye]: oneCell,
  [BlockKind.step]: oneCell,
  [BlockKind.wifTieUp]: oneCell,
  [BlockKind.image]: twoByTwo,
  [BlockKind.wifPreview]: twoByTwo,
}

/** The size of each block when it is added. */
export const startingSizes: Record<PageFormat, Record<BlockKind, BlockSize>> = {
  [PageFormat.letter]: {
    ...sharedSizes,
    [BlockKind.metadata]: threeByTwo,
    [BlockKind.calculations]: threeByTwo,
    [BlockKind.wifThreading]: threeByTwo,
    [BlockKind.wifTreadling]: twoByThree,
    [BlockKind.wifDrawdown]: { columns: 3, rows: 4 },
  },
  [PageFormat.a5]: {
    ...sharedSizes,
    [BlockKind.metadata]: { columns: 2, rows: 1 },
    [BlockKind.calculations]: twoByTwo,
    [BlockKind.wifThreading]: { columns: 2, rows: 1 },
    [BlockKind.wifTreadling]: { columns: 1, rows: 2 },
    [BlockKind.wifDrawdown]: twoByThree,
  },
}
