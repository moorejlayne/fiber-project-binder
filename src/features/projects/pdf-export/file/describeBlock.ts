import { WeavingKind } from '../../../../enums/weavingKind'
import { ProjectType } from '../../../../enums/projectType'
import { YardageRole } from '../../../../enums/yardageRole'
import { type TextLine, TextStyle } from '../../../../services/pdf/textLayout'
import type { Project } from '../../api/projectQueries'
import type { WeavingDetails } from '../../api/projectSaving'
import { compareSortKeys } from '../../api/sortKeys'
import type { SpinningDetails, SpinningFiber } from '../../api/spinning/spinningSaving'
import type { ProjectYarn } from '../../api/yarns/yarnQueries'
import {
  describeMissing,
  describeYarnYards,
  formatInches,
  formatYards,
  inputLabels,
} from '../../project-details/calculations/describeCalculations'
import {
  type Calculation,
  type CalculationInput,
  calculateWeaving,
  fillInPairs,
  inchesPerYard,
} from '../../project-details/calculations/weavingCalculations'
import { formatOunces } from '../../project-details/spinning/describeFibers'
import {
  fiberLabels,
  formatCount,
  formatProjectDate,
  projectStatusLabels,
  projectTypeLabels,
  titleOrPlaceholder,
  weavingKindLabels,
  yardageRoleLabels,
} from '../../projectLabels'
import { describeWif } from '../../wifs/describeWif'
import type { ContentBlock } from '../content/contentTree'
import { BlockKind } from '../layout/pageFormats'

/** A project with its edits, also those that are not saved yet. */
export type PrintedProject = {
  project: Project
  details: WeavingDetails
  spinningDetails: SpinningDetails
  fibers: SpinningFiber[]
}

const title = (text: string): TextLine => ({ text, style: TextStyle.title })
/** Blank texts are left out, rather than printed as blank lines. */
const text = (style: TextStyle, ...parts: (string | null | undefined | false)[]): TextLine[] => {
  const joined = parts.filter(Boolean).join(' · ')
  return joined ? [{ text: joined, style }] : []
}
const number = (label: string, value: string): TextLine => ({
  text: label,
  value,
  style: TextStyle.body,
})

/** The yarn to spin, and the fibers in it. */
const describeSpinning = ({ spinningDetails, fibers }: PrintedProject): TextLine[] => {
  const { singles_thickness, yarn_thickness, yardage_yd, color } = spinningDetails
  return [
    ...text(
      TextStyle.body,
      singles_thickness && `Singles ${singles_thickness}`,
      yarn_thickness && `Yarn ${yarn_thickness}`,
      yardage_yd !== null && formatYards(yardage_yd),
      color,
    ),
    ...text(
      TextStyle.body,
      ...fibers.map(({ name, weight_oz }) =>
        [name, weight_oz !== null && formatOunces(weight_oz)].filter(Boolean).join(' '),
      ),
    ),
  ]
}

const describeProject = (printed: PrintedProject): TextLine[] => {
  const { project, details, spinningDetails } = printed
  const isSpinning = project.type === ProjectType.spinning
  const isWeaving = project.type === ProjectType.weaving
  const loomCounts = {
    [WeavingKind.multiShaft]: [formatCount(details.shafts, 'shaft')],
    [WeavingKind.tablet]: [
      formatCount(details.tablet_count, 'tablet'),
      formatCount(details.holes_per_tablet, 'hole'),
    ],
    [WeavingKind.inkle]: [],
    [WeavingKind.tapestry]: [],
  }[details.kind]
  return [
    title(titleOrPlaceholder(project.title)),
    ...text(TextStyle.body, project.summary),
    ...text(
      TextStyle.label,
      project.project_date && formatProjectDate(project.project_date),
      projectStatusLabels[project.status],
      projectTypeLabels[project.type],
      ...(isWeaving ? [weavingKindLabels[details.kind], ...loomCounts, details.structure] : []),
      ...(isSpinning ? [spinningDetails.spinning_type, spinningDetails.ply] : []),
    ),
    ...text(
      TextStyle.label,
      project.fiber && fiberLabels[project.fiber],
      project.fiber_size,
      project.fiber_details,
    ),
    ...(isSpinning ? describeSpinning(printed) : []),
    ...text(TextStyle.body, project.description),
  ]
}

const describeCalculations = ({ details }: PrintedProject): TextLine[] => {
  const inputs = fillInPairs(details)
  const results = calculateWeaving(details)
  const result = (label: string, { value, missingInputs }: Calculation, format = formatYards) =>
    number(label, value === null ? describeMissing(missingInputs) : format(value))
  return [
    result(
      'Total warp length',
      results.warpLengthInches,
      (value) => `${formatInches(value)} (${formatYards(value / inchesPerYard)})`,
    ),
    result('Warp yarn', results.warpYards),
    result('Weft yarn', results.weftYards),
    result('Total yarn', results.totalYards),
    result('Final length per project', results.finalLengthInches, formatInches),
    result('Final width', results.finalWidthInches, formatInches),
    title('Worked out from'),
    ...(Object.keys(inputLabels) as CalculationInput[]).flatMap((input) =>
      inputs[input] === null
        ? []
        : [
            number(
              inputLabels[input],
              inputs[input].toLocaleString(undefined, { maximumFractionDigits: 2 }),
            ),
          ],
    ),
  ]
}

const describeFinishing = ({ project, details, spinningDetails }: PrintedProject): TextLine[] => {
  if (project.type === ProjectType.spinning)
    return [title('Finishing'), ...text(TextStyle.body, spinningDetails.wet_finishing)]
  const size = (label: string, before: number | null, after: number | null) =>
    before === null && after === null
      ? []
      : [
          number(
            label,
            [before, after]
              .map((inches) => (inches === null ? '?' : formatInches(inches)))
              .join(' → '),
          ),
        ]
  return [
    title('Finishing'),
    ...size('Length', details.pre_length_in, details.post_length_in),
    ...size('Width', details.pre_width_in, details.post_width_in),
    ...text(TextStyle.body, details.wet_finishing),
  ]
}

const describeYarn = (
  yarn: ProjectYarn,
  isFinalDesign: boolean,
  { details }: PrintedProject,
): TextLine[] => {
  const { brand, line, color_name, color_number, hex, fiber, size, final_design: entry } = yarn
  const describeThreads = (threads: number | null, unit: string, yards: string) =>
    text(TextStyle.body, formatCount(threads, unit), yards)
  const { warpYards, weftYards } = calculateWeaving(details)
  const { total_ends, picks_per_project } = fillInPairs(details)
  return [
    { ...title(color_name || 'Unnamed yarn'), swatch: hex },
    ...text(TextStyle.body, brand, line),
    ...text(TextStyle.label, color_number, size, fiber && fiberLabels[fiber]),
    ...(isFinalDesign && entry
      ? [
          ...text(TextStyle.label, `Used for: ${yardageRoleLabels[entry.yardage_role]}`),
          ...(entry.yardage_role === YardageRole.weft
            ? []
            : describeThreads(
                entry.ends,
                'end',
                describeYarnYards(warpYards, entry.ends, total_ends),
              )),
          ...(entry.yardage_role === YardageRole.warp
            ? []
            : describeThreads(
                entry.picks,
                'pick',
                describeYarnYards(weftYards, entry.picks, picks_per_project),
              )),
        ]
      : []),
  ]
}

/** The text of a block. A picture or a chart goes below it, if the block has one. */
export const describeBlock = (block: ContentBlock, printed: PrintedProject): TextLine[] => {
  switch (block.kind) {
    case BlockKind.metadata:
      return describeProject(printed)
    case BlockKind.calculations:
      return describeCalculations(printed)
    case BlockKind.finishing:
      return describeFinishing(printed)
    case BlockKind.note:
      return text(TextStyle.body, block.card.body.trim())
    case BlockKind.image:
      return text(TextStyle.label, block.card.body.trim())
    case BlockKind.yarn:
      return describeYarn(block.yarn, block.isFinalDesign, printed)
    case BlockKind.palette:
      return [
        title(block.label),
        ...block.yarns
          .flatMap((yarn) =>
            yarn.swatches
              .filter(({ palette_id }) => palette_id === block.palette.id)
              .map(({ sort_key }) => ({ ...yarn, sort_key })),
          )
          .sort(compareSortKeys)
          .map(({ hex, color_name, color_number }) => ({
            text: [color_name, color_number].filter(Boolean).join(' · ') || hex,
            style: TextStyle.body,
            swatch: hex,
          })),
      ]
    case BlockKind.wifPreview:
      return [title(block.wif.filename), ...text(TextStyle.label, describeWif(block.wif))]
    default:
      return [{ text: block.label, style: TextStyle.label }]
  }
}
