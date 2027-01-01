import { type ReactNode, useState } from 'react'
import { Button } from '../../../../components/button/Button'
import { CardTile } from '../../../../components/card/Card'
import { SortableCard, SortableCardGrid } from '../../../../components/card/SortableCards'
import { TrashIcon } from '../../../../components/icon/TrashIcon'
import { StatusMessage } from '../../../../components/layout/messages/StatusMessage'
import { Section } from '../../../../components/section/Section'
import {
  type ProjectItem,
  useAddItem,
  useDeleteItem,
  useMoveItem,
  useProjectItems,
} from '../../api/projectItems'
import type { Project } from '../../api/projectQueries'

type DyeingTable = 'dyes' | 'dyeing_steps'

/** Cards for the dyes or the steps of a project, and a tile to add one. */
export const DyeingCards = <Table extends DyeingTable>({
  project,
  table,
  title,
  noun,
  blankItem,
  renderContent,
}: {
  project: Project
  table: Table
  title: string
  /** What one of them is called, such as "dye". */
  noun: string
  blankItem: Omit<ProjectItem<Table>, 'id' | 'sort_key'>
  renderContent: (item: ProjectItem<Table>, index: number, isJustAdded: boolean) => ReactNode
}) => {
  const items = useProjectItems(project, table)
  const moveItem = useMoveItem(project.id, table)
  const [addedId, setAddedId] = useState<string>()
  const addItem = useAddItem(project.id, table, blankItem, setAddedId)

  return (
    <Section title={title}>
      <SortableCardGrid onMove={(oldIndex, newIndex) => moveItem(items, oldIndex, newIndex)}>
        {items.map((item, index) => (
          <SortableCard
            key={item.id}
            id={item.id}
            index={index}
            canMove={items.length > 1}
            moveLabel={`Move ${noun}`}
            actions={
              <DeleteButton
                projectId={project.id}
                table={table}
                itemId={item.id}
                noun={noun}
                name={item.name}
              />
            }
          >
            {renderContent(item, index, item.id === addedId)}
          </SortableCard>
        ))}
        <CardTile>
          <Button
            variant="tile"
            isBusy={addItem.isPending}
            busyLabel="Adding…"
            onClick={() => addItem.mutate(items)}
          >
            + Add {noun}
          </Button>
          {addItem.isError && (
            <StatusMessage isError>The {noun} could not be added. Try again.</StatusMessage>
          )}
        </CardTile>
      </SortableCardGrid>
    </Section>
  )
}

const DeleteButton = ({
  projectId,
  table,
  itemId,
  noun,
  name,
}: {
  projectId: string
  table: DyeingTable
  itemId: string
  noun: string
  name: string
}) => {
  const deleteItem = useDeleteItem(projectId, table, itemId)
  return (
    <Button
      variant="warning"
      icon={<TrashIcon />}
      busyLabel="Deleting…"
      confirmation={{
        title: `Delete ${name || `this ${noun}`}?`,
        message: 'This cannot be undone.',
        failureMessage: `The ${noun} could not be deleted. Try again.`,
        onConfirm: () => deleteItem.mutateAsync(),
      }}
    >
      {`Delete ${noun}`}
    </Button>
  )
}
