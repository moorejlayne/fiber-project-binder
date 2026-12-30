import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Button } from '../../../../components/button/Button'
import { CardTile } from '../../../../components/card/Card'
import { SortableCardGrid } from '../../../../components/card/SortableCards'
import { StatusMessage } from '../../../../components/layout/messages/StatusMessage'
import { Section } from '../../../../components/section/Section'
import { optionSaveKey, useAddYarnOption, useMoveYarnOption } from '../../api/yarns/yarnMutations'
import { type ProjectYarn, projectYarnsQuery } from '../../api/yarns/yarnQueries'
import { useSortedItems } from '../../api/useSortedItems'
import { YarnCard } from './YarnCard'
import { YarnPicker } from './YarnPicker'

/** The yarns that a project might use, and a tile to pick another. */
export const YarnOptions = ({ projectId }: { projectId: string }) => {
  const { data: yarns, isLoadingError } = useQuery(projectYarnsQuery(projectId))
  return (
    <Section title="Yarn options" level={3}>
      {isLoadingError && <StatusMessage isError>The yarns could not be loaded.</StatusMessage>}
      {yarns && <YarnOptionCards projectId={projectId} yarns={yarns} />}
    </Section>
  )
}

const YarnOptionCards = ({ projectId, yarns }: { projectId: string; yarns: ProjectYarn[] }) => {
  const [isPicking, setIsPicking] = useState(false)
  const addYarnOption = useAddYarnOption(projectId)
  const moveYarnOption = useMoveYarnOption(projectId)
  const options = useMemo(
    () => yarns.flatMap((yarn) => (yarn.option ? [{ ...yarn, ...yarn.option }] : [])),
    [yarns],
  )
  const sortedOptions = useSortedItems(options, ({ id }) => optionSaveKey(projectId, id))

  return (
    <>
      <SortableCardGrid
        onMove={(oldIndex, newIndex) => moveYarnOption(sortedOptions, oldIndex, newIndex)}
      >
        {sortedOptions.map((yarn, index) => (
          <YarnCard
            key={yarn.id}
            projectId={projectId}
            yarn={yarn}
            index={index}
            isOnlyCard={sortedOptions.length === 1}
          />
        ))}
        <CardTile>
          <Button variant="tile" onClick={() => setIsPicking(true)}>
            + Add yarn
          </Button>
        </CardTile>
      </SortableCardGrid>
      {isPicking && (
        <YarnPicker
          pickedLibraryIds={options.flatMap(({ library_yarn_id }) => library_yarn_id ?? [])}
          isAdding={addYarnOption.isPending}
          hasFailed={addYarnOption.isError}
          onPick={(choice, newId) =>
            addYarnOption.mutate(
              { choice, newId, lastSortKey: sortedOptions.at(-1)?.sort_key ?? null },
              { onSuccess: () => setIsPicking(false) },
            )
          }
          onClose={() => {
            addYarnOption.reset()
            setIsPicking(false)
          }}
        />
      )}
    </>
  )
}
