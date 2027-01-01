import { useQuery } from '@tanstack/react-query'
import { Fragment, type ReactNode, useMemo, useState } from 'react'
import { Button } from '../../../../components/button/Button'
import { CardTile } from '../../../../components/card/Card'
import { SortableCardGrid } from '../../../../components/card/SortableCards'
import { LoadingMessage } from '../../../../components/layout/messages/LoadingMessage'
import { StatusMessage } from '../../../../components/layout/messages/StatusMessage'
import { useSortedItems } from '../../api/useSortedItems'
import { listSaveKey, listYarns, useAddYarn, useMoveYarn } from '../../api/yarns/yarnMutations'
import { type ProjectYarn, projectYarnsQuery, type YarnList } from '../../api/yarns/yarnQueries'
import type { YarnCardProperties } from './YarnCard'
import { YarnPicker } from './YarnPicker'

type YarnCardsProperties = {
  projectId: string
  list: YarnList
  renderCard: (properties: YarnCardProperties) => ReactNode
}

/** The yarns in one of a project's lists, and a tile to pick another. */
export const YarnCards = (properties: YarnCardsProperties) => {
  const { data: yarns, isLoadingError } = useQuery(projectYarnsQuery(properties.projectId))
  if (isLoadingError) return <StatusMessage isError>The yarns could not be loaded.</StatusMessage>
  if (!yarns) return <LoadingMessage isQuiet />
  return <LoadedYarnCards {...properties} yarns={yarns} />
}

const LoadedYarnCards = ({
  projectId,
  list,
  renderCard,
  yarns,
}: YarnCardsProperties & { yarns: ProjectYarn[] }) => {
  const [isPicking, setIsPicking] = useState(false)
  const addYarn = useAddYarn(projectId, list)
  const moveYarn = useMoveYarn(projectId, list)
  const listedYarns = useMemo(() => listYarns(yarns, list), [yarns, list])
  const sortedYarns = useSortedItems(listedYarns, ({ id }) => listSaveKey(projectId, id, list))

  return (
    <>
      <SortableCardGrid onMove={(oldIndex, newIndex) => moveYarn(sortedYarns, oldIndex, newIndex)}>
        {sortedYarns.map((yarn, index) => (
          <Fragment key={yarn.id}>
            {renderCard({ projectId, yarn, index, isOnlyCard: sortedYarns.length === 1 })}
          </Fragment>
        ))}
        <CardTile>
          <Button variant="tile" onClick={() => setIsPicking(true)}>
            + Add yarn
          </Button>
        </CardTile>
      </SortableCardGrid>
      {isPicking && (
        <YarnPicker
          title="Add a yarn"
          pickedLibraryIds={listedYarns.flatMap(({ library_yarn_id }) => library_yarn_id ?? [])}
          isAdding={addYarn.isPending}
          hasFailed={addYarn.isError}
          onPick={(choice, newId) =>
            addYarn.mutate({ choice, newId, yarns }, { onSuccess: () => setIsPicking(false) })
          }
          onClose={() => {
            addYarn.reset()
            setIsPicking(false)
          }}
        />
      )}
    </>
  )
}
