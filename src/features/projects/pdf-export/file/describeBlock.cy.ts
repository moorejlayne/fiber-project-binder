import { makeNoteCard, scarf } from '../../../../../cypress/support/madeUpProject'
import { makeProjectYarn, makeYarn } from '../../../../../cypress/support/madeUpYarn'
import { CardSection } from '../../../../enums/cardSection'
import { Fiber } from '../../../../enums/fiber'
import { DyeForm } from '../../../../enums/dyeForm'
import { DyeType } from '../../../../enums/dyeType'
import { FiberClass } from '../../../../enums/fiberClass'
import { MaterialFormat } from '../../../../enums/materialFormat'
import { ProjectType } from '../../../../enums/projectType'
import { WeavingKind } from '../../../../enums/weavingKind'
import { YardageRole } from '../../../../enums/yardageRole'
import type { Project } from '../../api/projectQueries'
import { defaultWeavingDetails, type WeavingDetails } from '../../api/projectSaving'
import { defaultDyeingDetails, type DyeingDetails } from '../../api/dyeing/dyeingSaving'
import {
  defaultSpinningDetails,
  type SpinningDetails,
  type SpinningFiber,
} from '../../api/spinning/spinningSaving'
import type { ContentBlock } from '../content/contentTree'
import { describeBlock } from './describeBlock'

const describeIt = (
  block: object,
  {
    project = {},
    details = {},
    spinningDetails = {},
    dyeingDetails = {},
    fibers = [],
  }: {
    project?: object
    details?: Partial<WeavingDetails>
    spinningDetails?: Partial<SpinningDetails>
    dyeingDetails?: Partial<DyeingDetails>
    fibers?: SpinningFiber[]
  } = {},
) =>
  describeBlock({ id: 'block', label: 'Label', ...block } as ContentBlock, {
    project: { ...scarf, ...project } as unknown as Project,
    details: { ...defaultWeavingDetails, ...details },
    spinningDetails: { ...defaultSpinningDetails, ...spinningDetails },
    dyeingDetails: { ...defaultDyeingDetails, ...dyeingDetails },
    fibers,
  }).map(({ text, value }) => (value === undefined ? text : `${text}: ${value}`))

describe('Text of a block', () => {
  it('has the details of a project, without the blank ones', () => {
    expect(describeIt({ kind: 'metadata' })).to.deep.equal([
      'Twill scarf',
      'Planning · Weaving · Multi-shaft',
    ])
    const project = {
      summary: 'Warm',
      description: 'For winter',
      project_date: '2027-01-05',
      fiber: Fiber.wool,
      fiber_size: '8/2',
    }
    const tablet = { kind: WeavingKind.tablet, tablet_count: 20, holes_per_tablet: 4 }
    const lines = describeIt({ kind: 'metadata' }, { project, details: tablet })
    expect(lines).to.include.members(['Warm', 'Wool · 8/2', 'For winter'])
    expect(lines[2]).to.match(/2027.* · Tablet · 20 tablets · 4 holes$/)
    expect(
      describeIt({ kind: 'metadata' }, { project: { type: ProjectType.dyeing, title: '' } }),
    ).to.deep.equal(['Untitled project', 'Planning · Dyeing'])
  })

  it('has the yarn of a spinning project, its fibers and its finishing', () => {
    const project = { type: ProjectType.spinning, fiber: Fiber.wool }
    const spinningDetails = {
      spinning_type: 'Worsted',
      ply: '3-ply',
      singles_thickness: '30 wpi',
      yarn_thickness: '',
      yardage_yd: 420,
      color: 'Heather gray',
      wet_finishing: 'Warm soak',
    }
    const fibers = [
      { id: 'a', name: 'Corriedale', weight_oz: 4.5, sort_key: 'a0' },
      { id: 'b', name: '', weight_oz: 1, sort_key: 'a1' },
      { id: 'c', name: 'Silk', weight_oz: null, sort_key: 'a2' },
      { id: 'd', name: '', weight_oz: null, sort_key: 'a3' },
    ]
    const printed = { project, spinningDetails, fibers }
    expect(describeIt({ kind: 'metadata' }, printed)).to.deep.equal([
      'Twill scarf',
      'Planning · Spinning · Worsted · 3-ply',
      'Wool',
      'Singles 30 wpi · 420 yd · Heather gray',
      'Corriedale 4.5 oz · 1 oz · Silk',
    ])
    expect(describeIt({ kind: 'finishing' }, printed)).to.deep.equal(['Finishing', 'Warm soak'])
    expect(
      describeIt({ kind: 'metadata' }, { project: { type: ProjectType.spinning } }),
    ).to.have.length(2)
  })

  it('has what is dyed, the dyes and the steps of a dyeing project', () => {
    const dyeingDetails = {
      dye_type: DyeType.acid,
      method: 'Immersion',
      fiber_class: FiberClass.animal,
      material_format: MaterialFormat.yarn,
      dry_weight_g: 200,
      wet_finishing: 'Rinse twice',
    }
    const printed = { project: { type: ProjectType.dyeing }, dyeingDetails }
    expect(describeIt({ kind: 'metadata' }, printed)).to.deep.equal([
      'Twill scarf',
      'Planning · Dyeing · Acid dye · Immersion',
      'Fiber type: Animal · Format: Yarn · Dry weight: 200 g',
    ])
    expect(describeIt({ kind: 'finishing' }, printed)).to.deep.equal(['Finishing', 'Rinse twice'])

    const dye = {
      name: 'Sapphire',
      brand: 'Made Up Dyes',
      hex: '#2D5597',
      amount_g: 4,
      form: DyeForm.mixed as DyeForm,
      mixed_with: 'Water',
      liquid_ml: 400,
    }
    expect(describeIt({ kind: 'dye', dye }, printed)).to.deep.equal([
      'Sapphire',
      'Made Up Dyes',
      '4 g · 2% of fiber',
      'Mixed · Water · 400 ml',
    ])
    const dryDye = { ...dye, name: '', brand: '', hex: null, amount_g: null, form: DyeForm.dry }
    expect(describeIt({ kind: 'dye', dye: dryDye }, printed)).to.deep.equal(['Unnamed dye', 'Dry'])

    const step = {
      name: 'Dye',
      description: 'Stir often',
      temperature: '185 °F',
      duration: '30 min',
      is_done: true,
      outcome: 'Took 40 min',
    }
    expect(describeIt({ kind: 'step', step, stepNumber: 2 })).to.deep.equal([
      '2. Dye',
      '185 °F · 30 min',
      'Stir often',
      'Done · Took 40 min',
    ])
  })

  it('has the calculations, and says what is missing', () => {
    const lines = describeIt(
      { kind: 'calculations' },
      {
        details: {
          length_on_loom_in: 72,
          project_count: 1,
          sampling_in: 0,
          length_take_up_pct: 0,
          fringe_per_project_in: 0,
          loom_waste_in: 36,
        },
      },
    )
    expect(lines).to.include.members([
      'Total warp length: 108 in (3 yd)',
      'Warp yarn: Needs Width of project on loom (in)',
      'Loom waste (in): 36',
    ])
    expect(lines.join()).not.to.contain('Sett (epi)')
  })

  it('has how the piece was finished', () => {
    const details = {
      wet_finishing: 'Hand wash',
      pre_length_in: 70,
      post_length_in: 66,
      pre_width_in: 9,
    }
    expect(describeIt({ kind: 'finishing' }, { details })).to.deep.equal([
      'Finishing',
      'Length: 70 in → 66 in',
      'Width: 9 in → ?',
      'Hand wash',
    ])
    expect(describeIt({ kind: 'finishing' })).to.deep.equal(['Finishing'])
  })

  it('has a yarn, with its yardage only in the Final Design', () => {
    const details = {
      total_ends: 100,
      length_on_loom_in: 36,
      project_count: 1,
      sampling_in: 0,
      length_take_up_pct: 0,
      fringe_per_project_in: 0,
      loom_waste_in: 0,
    }
    const yarn = makeProjectYarn(makeYarn('Indigo'), 'a0', {
      final_design: { sort_key: 'a0', yardage_role: YardageRole.both, ends: 40, picks: 1 },
    })
    const block = { kind: 'yarn', yarn, isFinalDesign: true }
    expect(describeIt(block, { details })).to.deep.equal([
      'Indigo',
      'Made Up Mill · Cotton 8/2',
      '8/2 · Cotton',
      'Used for: Both',
      '40 ends · 40 yd',
      '1 pick · Needs 3 more numbers in Calculations',
    ])
    for (const [role, leftOut] of [
      [YardageRole.warp, 'pick'],
      [YardageRole.weft, 'ends'],
    ] as const) {
      const other = { ...yarn, final_design: { ...yarn.final_design!, yardage_role: role } }
      expect(describeIt({ ...block, yarn: other }, { details }).join()).not.to.contain(leftOut)
    }
    expect(describeIt({ ...block, isFinalDesign: false })).to.have.length(3)
  })

  it('has the colors of a palette in their order', () => {
    const inPalette = (sortKey: string) => ({
      swatches: [{ palette_id: 'autumn', sort_key: sortKey }],
    })
    const yarns = [
      makeProjectYarn(makeYarn('', { hex: '#112233' }), 'a0', inPalette('a1')),
      makeProjectYarn(makeYarn('Rust', { color_number: '12' }), 'a1', inPalette('a0')),
      makeProjectYarn(makeYarn('Other'), 'a2'),
    ]
    expect(
      describeIt({ kind: 'palette', label: 'Autumn', palette: { id: 'autumn' }, yarns }),
    ).to.deep.equal(['Autumn', 'Rust · 12', '#112233'])
  })

  it('has a note as it was written, and the name of a part of a draft', () => {
    const card = makeNoteCard('one', CardSection.finalNotes, ' Reed 12\nSley 2 ')
    expect(describeIt({ kind: 'note', card })).to.deep.equal(['Reed 12\nSley 2'])
    expect(describeIt({ kind: 'image', card: { ...card, body: '' } })).to.deep.equal([])
    expect(describeIt({ kind: 'wifThreading', label: 'Threading of a.wif' })).to.deep.equal([
      'Threading of a.wif',
    ])
  })
})
