import { Button } from '../../../../components/button/Button'
import { TrashIcon } from '../../../../components/icon/TrashIcon'
import { Section } from '../../../../components/section/Section'
import { useRemoveYarnOption, useYarnAutosave } from '../../api/yarns/yarnMutations'
import { YarnList } from '../../api/yarns/yarnQueries'
import { FinalDesignButton } from './final-design/FinalDesignButton'
import { describeDeletion } from './describeDeletion'
import { YarnCard, type YarnCardProperties } from './YarnCard'
import { YarnCards } from './YarnCards'

/** The yarns that a project might use. */
export const YarnOptions = ({ projectId }: { projectId: string }) => (
  <Section title="Yarn options" level={3}>
    <YarnCards
      projectId={projectId}
      list={YarnList.option}
      renderCard={(properties) => <YarnOptionCard {...properties} />}
    />
  </Section>
)

const YarnOptionCard = (properties: YarnCardProperties) => {
  const { projectId, yarn: loadedYarn } = properties
  const { changes } = useYarnAutosave(projectId, loadedYarn.id)
  const removeOption = useRemoveYarnOption(projectId, loadedYarn)
  const yarn = { ...loadedYarn, ...changes }
  const isInFinalDesign = yarn.final_design !== null

  return (
    <YarnCard
      {...properties}
      removeButton={
        <Button
          variant="warning"
          icon={<TrashIcon />}
          disabled={isInFinalDesign}
          busyLabel="Removing…"
          confirmation={{
            title: `Remove ${yarn.color_name || 'this yarn'}?`,
            message:
              yarn.swatches.length > 0
                ? 'It stays in the color palettes that have it.'
                : describeDeletion(yarn),
            confirmLabel: 'Remove yarn',
            failureMessage: 'The yarn could not be removed. Try again.',
            onConfirm: () => removeOption.mutateAsync(),
          }}
        >
          {isInFinalDesign ? 'Remove yarn (take it out of Final Design first)' : 'Remove yarn'}
        </Button>
      }
      choices={
        <FinalDesignButton projectId={projectId} yarn={loadedYarn} variant="chip">
          {isInFinalDesign ? 'In Final Design' : 'Add to Final Design'}
        </FinalDesignButton>
      }
    />
  )
}
