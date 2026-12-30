import { Button } from '../../../../components/button/Button'
import { TrashIcon } from '../../../../components/icon/TrashIcon'
import { Section } from '../../../../components/section/Section'
import { isEdited } from '../../../yarn-library/yarn/yarnFields'
import { useRemoveYarnOption, useYarnAutosave } from '../../api/yarns/yarnMutations'
import { YarnList } from '../../api/yarns/yarnQueries'
import { FinalDesignButton } from './final-design/FinalDesignButton'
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
  const removeOption = useRemoveYarnOption(projectId, loadedYarn.id)
  const yarn = { ...loadedYarn, ...changes }
  const original = yarn.library_yarn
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
            message: !original
              ? 'It is only in this project and not in your Yarn Catalog, so this cannot be undone.'
              : isEdited(yarn, original)
                ? "This deletes only this project's copy, with your changes to it. The original stays in your Yarn Catalog."
                : "This deletes only this project's copy. The yarn stays in your Yarn Catalog.",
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
