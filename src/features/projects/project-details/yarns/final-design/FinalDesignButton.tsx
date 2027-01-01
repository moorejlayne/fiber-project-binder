import { Button } from '../../../../../components/button/Button'
import { useFinalDesignAutosave, useFinalDesignChoice } from '../../../api/yarns/yarnMutations'
import type { ProjectYarn } from '../../../api/yarns/yarnQueries'

/** Puts a yarn in the Final Design, or takes it out. Asks first if that loses numbers someone entered. */
export const FinalDesignButton = ({
  projectId,
  yarn,
  variant,
  children,
}: {
  projectId: string
  yarn: ProjectYarn
  /** A chip stays pressed while the yarn is in the Final Design. */
  variant: 'chip' | 'tertiary'
  children: string
}) => {
  const { add, remove } = useFinalDesignChoice(projectId, yarn)
  const { changes } = useFinalDesignAutosave(projectId, yarn.id)
  const entry = yarn.final_design && { ...yarn.final_design, ...changes }
  const hasNumbers = entry !== null && (entry.ends !== null || entry.picks !== null)

  const action = hasNumbers
    ? {
        confirmation: {
          title: `Remove ${yarn.color_name || 'this yarn'} from Final Design?`,
          message: 'Its ends and picks are lost. The yarn stays in Yarn options.',
          confirmLabel: 'Remove from Final Design',
          failureMessage: 'The yarn could not be removed. Try again.',
          onConfirm: () => remove.mutateAsync(),
        },
      }
    : { onClick: () => (entry ? remove : add).mutate() }

  return (
    <>
      <Button
        variant={variant}
        changesData
        aria-pressed={variant === 'chip' ? entry !== null : undefined}
        isBusy={add.isPending || remove.isPending}
        {...action}
      >
        {children}
      </Button>
      {!hasNumbers && (add.isError || remove.isError) && (
        <span role="alert">Final Design could not be changed. Try again.</span>
      )}
    </>
  )
}
