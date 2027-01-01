import { Button } from '../../../../components/button/Button'
import { Popover } from '../../../../components/popover/Popover'
import { Swatch } from '../../../../components/swatch/Swatch'
import { isEdited } from '../../../yarn-library/yarn/yarnFields'
import { useRemoveSwatch } from '../../api/palettes/paletteMutations'
import { useYarnAutosave } from '../../api/yarns/yarnMutations'
import type { ProjectYarn } from '../../api/yarns/yarnQueries'
import { describeDeletion } from '../yarns/describeDeletion'
import { FinalDesignButton } from '../yarns/final-design/FinalDesignButton'
import styles from './PaletteCard.module.css'

/** One color of a palette. Pointing at it shows which yarn it is and what can be done with it. */
export const PaletteSwatch = ({
  projectId,
  paletteId,
  yarn: loadedYarn,
}: {
  projectId: string
  paletteId: string
  yarn: ProjectYarn
}) => {
  const { changes } = useYarnAutosave(projectId, loadedYarn.id)
  const removeSwatch = useRemoveSwatch(projectId, paletteId, loadedYarn)
  const yarn = { ...loadedYarn, ...changes }
  const name = yarn.color_name || yarn.hex
  const details = [yarn.brand, yarn.line].filter(Boolean).join(' · ')

  const isInAnotherList = yarn.option !== null || yarn.swatches.length > 1
  const isWorthAsking =
    !isInAnotherList && (yarn.library_yarn === null || isEdited(yarn, yarn.library_yarn))

  return (
    <Popover
      trigger={
        // The panel says the same as a tooltip would.
        <Button icon={<Swatch hex={yarn.hex} />} title={undefined}>
          {name}
        </Button>
      }
    >
      <p className={styles.name}>{name}</p>
      <p className={styles.details}>{details}</p>
      <div className={styles.actions}>
        <FinalDesignButton projectId={projectId} yarn={yarn} variant="chip">
          {yarn.final_design ? 'In Final Design' : 'Add to Final Design'}
        </FinalDesignButton>
        <Button
          variant="tertiary"
          changesData
          isBusy={removeSwatch.isPending}
          {...(isWorthAsking
            ? {
                confirmation: {
                  title: `Remove ${name}?`,
                  message: describeDeletion(yarn),
                  failureMessage: 'The color could not be removed. Try again.',
                  onConfirm: () => removeSwatch.mutateAsync(),
                },
              }
            : { onClick: () => removeSwatch.mutate() })}
        >
          Remove from palette
        </Button>
        {!isWorthAsking && removeSwatch.isError && (
          <span role="alert">The color could not be removed. Try again.</span>
        )}
      </div>
    </Popover>
  )
}
