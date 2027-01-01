import { Constants } from '../services/supabase/database.types'
import { CardKind } from './cardKind'
import { CardSection } from './cardSection'
import { DyeForm } from './dyeForm'
import { DyeType } from './dyeType'
import { Fiber } from './fiber'
import { FiberClass } from './fiberClass'
import { MaterialFormat } from './materialFormat'
import { ProjectStatus } from './projectStatus'
import { ProjectType } from './projectType'
import { WeavingKind } from './weavingKind'
import { WifDrive } from './wifDrive'
import { WifShed } from './wifShed'
import { YardageRole } from './yardageRole'
import { YarnOrigin } from './yarnOrigin'

const enumsByDatabaseName = {
  card_kind: CardKind,
  card_section: CardSection,
  dye_form: DyeForm,
  dye_type: DyeType,
  fiber: Fiber,
  fiber_class: FiberClass,
  material_format: MaterialFormat,
  project_status: ProjectStatus,
  project_type: ProjectType,
  weaving_kind: WeavingKind,
  wif_drive: WifDrive,
  wif_shed: WifShed,
  yardage_role: YardageRole,
  yarn_origin: YarnOrigin,
}

describe('Enums', () => {
  it('list every database enum, with its choices in the same order', () => {
    const choicesByDatabaseName = Object.fromEntries(
      Object.entries(enumsByDatabaseName).map(([databaseName, choices]) => [
        databaseName,
        Object.values(choices),
      ]),
    )
    expect(choicesByDatabaseName).to.deep.equal(Constants.public.Enums)
  })
})
