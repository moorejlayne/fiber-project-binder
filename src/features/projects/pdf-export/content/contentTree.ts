import { CardKind } from '../../../../enums/cardKind'
import { CardSection } from '../../../../enums/cardSection'
import { ProjectType } from '../../../../enums/projectType'
import type { Card } from '../../api/cardQueries'
import type { Palette } from '../../api/palettes/paletteQueries'
import type { Dye, DyeingStep } from '../../api/dyeing/dyeingSaving'
import type { ProjectYarn } from '../../api/yarns/yarnQueries'
import { BlockKind } from '../layout/pageFormats'

/** One thing that can be put on a page, with what it shows. */
export type ContentBlock = {
  /** Names the block in a saved layout, so it must never change. */
  id: string
  label: string
  /** The heading it prints under. */
  section?: string
  /** Starts a new page when it is added, if no other such block is placed yet. */
  startsPage?: boolean
} & (
  | { kind: 'metadata' | 'calculations' | 'finishing' }
  | { kind: 'note' | 'image'; card: Card }
  | { kind: 'palette'; palette: Palette; yarns: ProjectYarn[] }
  | { kind: 'yarn'; yarn: ProjectYarn; isFinalDesign: boolean }
  | { kind: 'dye'; dye: Dye }
  | { kind: 'step'; step: DyeingStep; stepNumber: number }
  | WifPart
)

type Wif = NonNullable<Card['wif']>
type WifPart = {
  kind: 'wifPreview' | 'wifThreading' | 'wifTreadling' | 'wifTieUp' | 'wifDrawdown'
  /** The name of the part alone, where the file is clear. */
  partLabel: string
  wif: Wif
}
export type WifBlock = ContentBlock & WifPart

/** A line in the list of content. */
export type ContentItem =
  | { block: ContentBlock }
  /** A WIF file, with a block for each part of its draft. */
  | { id: string; label: string; wifBlocks: WifBlock[] }
  | { id: string; label: string; items: ContentItem[] }

/** Everything in a project that can be printed, with the lists in their order. */
export type ProjectContent = {
  type: ProjectType
  cards: Card[]
  palettes: Palette[]
  /** All the yarns of the project. */
  yarns: ProjectYarn[]
  yarnOptions: ProjectYarn[]
  finalYarns: ProjectYarn[]
  dyes: Dye[]
  steps: DyeingStep[]
}

const wifPartLabels: Record<WifPart['kind'], string> = {
  [BlockKind.wifPreview]: 'Preview',
  [BlockKind.wifThreading]: 'Threading',
  [BlockKind.wifTreadling]: 'Treadling',
  [BlockKind.wifTieUp]: 'Tie-up',
  [BlockKind.wifDrawdown]: 'Drawdown',
}

const makeWifItem = (cardId: string, wif: Wif, startsPage: boolean): ContentItem => {
  // Without them, the file has the shafts to lift for each pick.
  const hasTreadles = Boolean(wif.treadles)
  return {
    id: `wif:${cardId}`,
    label: wif.filename,
    wifBlocks: (Object.keys(wifPartLabels) as WifPart['kind'][])
      .filter((kind) => kind !== BlockKind.wifTieUp || hasTreadles)
      .map((kind) => {
        const partLabel =
          kind === BlockKind.wifTreadling && !hasTreadles ? 'Liftplan' : wifPartLabels[kind]
        const label = `${partLabel} of ${wif.filename}`
        return { id: `${kind}:${cardId}`, kind, label, partLabel, wif, startsPage }
      }),
  }
}

/** The first line with something on it. */
const getFirstLine = ({ body }: Card) => body.trim().split('\n')[0]

/** Lists what can be printed, in the order that the project page shows it. Leaves out empty groups. */
export const getContentItems = ({
  type,
  cards,
  palettes,
  yarns,
  yarnOptions,
  finalYarns,
  dyes,
  steps,
}: ProjectContent): ContentItem[] => {
  const isWeaving = type === ProjectType.weaving

  const cardItems = (section: CardSection): ContentItem[] => {
    let imageCount = 0
    return cards
      .filter((card) => card.section === section)
      .map((card) => {
        if (card.wif) return makeWifItem(card.id, card.wif, section === CardSection.finalWifs)
        if (card.kind === CardKind.note)
          return {
            block: {
              id: `card:${card.id}`,
              kind: BlockKind.note,
              label: getFirstLine(card) || 'Blank note',
              card,
            },
          }
        imageCount += 1
        return {
          block: {
            id: `card:${card.id}`,
            kind: BlockKind.image,
            label: getFirstLine(card) || `Image ${imageCount}`,
            card,
          },
        }
      })
  }
  const yarnItems = (listedYarns: ProjectYarn[], isFinalDesign: boolean): ContentItem[] =>
    listedYarns.map((yarn) => ({
      block: {
        // A yarn of the Final Design is also in the Yarn options, and prints differently there.
        id: `${isFinalDesign ? 'finalYarn' : 'yarnOption'}:${yarn.id}`,
        kind: BlockKind.yarn,
        label: yarn.color_name || 'Unnamed yarn',
        yarn,
        isFinalDesign,
      },
    }))
  const group = (id: string, label: string, ...lists: ContentItem[][]): ContentItem[] => {
    const items = lists.flat()
    for (const block of getBlocks(items)) block.section = label
    return items.length > 0 ? [{ id, label, items }] : []
  }

  return [
    {
      block: {
        id: 'metadata',
        kind: BlockKind.metadata,
        label: 'Project details',
        section: 'Project Details',
      },
    },
    ...group(
      'planning',
      'Planning',
      cardItems(CardSection.planning),
      dyes.map((dye) => ({
        block: {
          id: `dye:${dye.id}`,
          kind: BlockKind.dye,
          label: dye.name || 'Unnamed dye',
          dye,
        },
      })),
      steps.map((step, index) => ({
        block: {
          id: `step:${step.id}`,
          kind: BlockKind.step,
          label: `${index + 1}. ${step.name || 'Unnamed step'}`,
          step,
          stepNumber: index + 1,
        },
      })),
    ),
    ...group(
      'brainstorming',
      'Brainstorming',
      cardItems(CardSection.brainstorming),
      palettes.map((palette) => ({
        block: {
          id: `palette:${palette.id}`,
          kind: BlockKind.palette,
          label: palette.name || 'Unnamed palette',
          palette,
          yarns,
        },
      })),
      yarnItems(yarnOptions, false),
    ),
    ...(isWeaving
      ? [
          {
            block: {
              id: 'calculations',
              kind: BlockKind.calculations,
              label: 'Calculations',
              section: 'Calculations',
            },
          },
        ]
      : []),
    ...group(
      'finalDesign',
      'Final Design',
      cardItems(CardSection.finalNotes),
      yarnItems(finalYarns, true),
      cardItems(CardSection.finalMockups),
      cardItems(CardSection.finalWifs),
    ),
    ...group('progress', 'Progress Log', cardItems(CardSection.progress)),
    ...group(
      'completed',
      'Completed',
      [{ block: { id: 'finishing', kind: BlockKind.finishing, label: 'Finishing' } }],
      cardItems(CardSection.completed),
    ),
  ]
}

/** Every block in some items, in their order. */
export const getBlocks = (items: ContentItem[]): ContentBlock[] =>
  items.flatMap((item) => {
    if ('block' in item) return [item.block]
    return 'wifBlocks' in item ? item.wifBlocks : getBlocks(item.items)
  })

/** What checking a whole group adds: everything in it, but of a WIF only the preview. */
export const getMainBlocks = (items: ContentItem[]): ContentBlock[] =>
  items.flatMap((item) => {
    if ('block' in item) return [item.block]
    return 'wifBlocks' in item ? item.wifBlocks.slice(0, 1) : getMainBlocks(item.items)
  })
