import { CardKind } from '../../src/enums/cardKind'
import type { CardSection } from '../../src/enums/cardSection'
import { DyeForm } from '../../src/enums/dyeForm'
import { ProjectStatus } from '../../src/enums/projectStatus'
import { ProjectType } from '../../src/enums/projectType'
import type { Card } from '../../src/features/projects/api/cardQueries'
import type {
  Dye,
  DyeingDetails,
  DyeingStep,
} from '../../src/features/projects/api/dyeing/dyeingSaving'
import type {
  SpinningDetails,
  SpinningFiber,
} from '../../src/features/projects/api/spinning/spinningSaving'

/** A weaving project as the database answers with it, for tests. */
export const scarf = {
  id: 'scarf-id',
  type: ProjectType.weaving as ProjectType,
  status: ProjectStatus.planning,
  title: 'Twill scarf',
  sort_key: 'a0',
  summary: '',
  description: '',
  project_date: null,
  fiber: null,
  fiber_size: '',
  fiber_details: '',
  favorite: false,
  weaving_details: null,
  spinning_details: null as Partial<SpinningDetails> | null,
  spinning_fibers: [] as SpinningFiber[],
  dyeing_details: null as Partial<DyeingDetails> | null,
  dyes: [] as Dye[],
  dyeing_steps: [] as DyeingStep[],
  pdf_export_layouts: {} as object,
}

const makeCard = (id: string, section: CardSection, fields: Partial<Card>): Card => ({
  id,
  section,
  kind: CardKind.note,
  body: '',
  sort_key: id,
  photo: null,
  wif: null,
  ...fields,
})

export const makeNoteCard = (id: string, section: CardSection, body: string) =>
  makeCard(id, section, { body })

export const makeImageCard = (id: string, section: CardSection) =>
  makeCard(id, section, {
    kind: CardKind.image,
    photo: {
      id: `photo-${id}`,
      storage_path: `${id}.jpg`,
      thumbnail_path: `${id}-small.jpg`,
      width: 400,
      height: 300,
    },
  })

export const makeWifCard = (id: string, section: CardSection, treadles = 2) =>
  makeCard(id, section, {
    kind: CardKind.wif,
    wif: { id: `wif-${id}`, filename: `${id}.wif`, shafts: 3, treadles, ends: 4, picks: 3 },
  })

export const makeDye = (id: string, name: string, sortKey = 'a0'): Dye => ({
  id,
  name,
  brand: '',
  hex: null,
  amount_g: null,
  form: DyeForm.dry,
  liquid_ml: null,
  mixed_with: '',
  sort_key: sortKey,
})

export const makeStep = (id: string, name: string, sortKey = 'a0'): DyeingStep => ({
  id,
  name,
  description: '',
  temperature: '',
  duration: '',
  is_done: false,
  outcome: '',
  sort_key: sortKey,
})
