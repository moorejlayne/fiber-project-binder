import { Accessibility } from '@dnd-kit/dom'
import { DragDropProvider, type DragMoveEvent } from '@dnd-kit/react'
import { type ComponentProps, useRef, useState } from 'react'
import { Button } from '../../../../components/button/Button'
import { ChipGroup } from '../../../../components/chips/ChipGroup'
import { StatusMessage } from '../../../../components/layout/messages/StatusMessage'
import { Section } from '../../../../components/section/Section'
import { useIsOnline } from '../../../../services/connection/useIsOnline'
import { useIsPhone } from '../../../../services/device/useIsPhone'
import { type ContentBlock, type ContentItem, getBlocks } from '../content/contentTree'
import type { PrintedProject } from '../file/describeBlock'
import { usePdfFile } from '../file/usePdfFile'
import { PageFormat, pageFormatLabels, pageSizes } from '../layout/pageFormats'
import {
  blankLayout,
  deletePage,
  isPageEmpty,
  isSamePlacement,
  type Placement,
  removeBlock,
} from '../layout/pdfLayout'
import { addBlocks, getDefaultLayout } from '../layout/defaultLayout'
import { useLayout } from '../layout/useLayout'
import { BlockPanel } from './BlockPanel'
import { ContentList } from './ContentList'
import { type DraggedData, getDroppedLayout, getHeldPoint, type HeldPoint } from './dragging'
import styles from './LayoutEditor.module.css'
import { PageSheet } from './PageSheet'

/** Leaves out the instructions for dragging with the keyboard, which works with buttons here. */
const removeAccessibility: ComponentProps<typeof DragDropProvider>['plugins'] = (plugins) =>
  plugins.filter((plugin) => plugin !== Accessibility)

/** A list of a project's content, and the pages to arrange it on. */
export const LayoutEditor = ({
  printed,
  items,
}: {
  printed: PrintedProject
  items: ContentItem[]
}) => {
  const isPhone = useIsPhone()
  const isOnline = useIsOnline()
  const [format, setFormat] = useState<PageFormat>(PageFormat.letter)
  const [selectedId, setSelectedId] = useState<string>()
  const [landingPlacement, setLandingPlacement] = useState<Placement>()
  const heldPoint = useRef<HeldPoint>(null)
  const blocks = getBlocks(items)
  const { layout, setLayout } = useLayout(printed.project, format, items)
  const { save, cutIds } = usePdfFile({ printed, blocks, format, layout })
  const isBlank = Object.keys(layout.placements).length === 0
  const grid = pageSizes[format]
  const selectedBlock = blocks.find(({ id }) => id === selectedId && layout.placements[id])

  const toggleBlocks = (toggledBlocks: ContentBlock[], isAdding: boolean) =>
    setLayout(
      isAdding
        ? addBlocks(layout, format, toggledBlocks, blocks)
        : toggledBlocks.reduce((changedLayout, { id }) => removeBlock(changedLayout, id), layout),
    )

  const showLanding = ({ operation }: Pick<DragMoveEvent, 'operation'>) => {
    const dropped = getDroppedLayout(layout, format, operation, heldPoint.current)
    const placement =
      dropped === layout
        ? undefined
        : dropped.placements[(operation.source!.data as DraggedData).block.id]
    // The same one again while it stays the same, so that not every move draws the pages again.
    setLandingPlacement((shown) => (isSamePlacement(shown, placement) ? shown : placement))
  }

  return (
    <DragDropProvider
      plugins={removeAccessibility}
      onDragStart={({ operation }) => {
        heldPoint.current = getHeldPoint(operation, layout)
      }}
      onDragMove={showLanding}
      onDragOver={showLanding}
      onDragEnd={({ operation, canceled }) => {
        setLandingPlacement(undefined)
        if (canceled) return
        const dropped = getDroppedLayout(layout, format, operation, heldPoint.current)
        if (dropped !== layout) setLayout(dropped)
      }}
    >
      <div className={styles.editor}>
        <div className={styles.content}>
          <div className={styles.paper}>
            <ChipGroup
              label="Paper"
              choiceLabels={pageFormatLabels}
              pressedChoices={[format]}
              onPress={(newFormat) => {
                setFormat(newFormat)
                setSelectedId(undefined)
              }}
            />
          </div>
          <Section title="Content" isCollapsible isOpenAtFirst>
            <p className={styles.hint}>
              {isPhone
                ? 'Check what to print. To move something on a page, hold it, then drag.'
                : 'Check what to print, or drag it onto a page.'}
            </p>
            <ContentList items={items} layout={layout} onToggle={toggleBlocks} />
          </Section>
        </div>
        <div className={styles.pages}>
          {Array.from({ length: layout.pageCount }, (_page, page) => (
            <PageSheet
              key={page}
              format={format}
              layout={layout}
              page={page}
              blocks={blocks}
              printed={printed}
              cutIds={cutIds}
              landingPlacement={landingPlacement?.page === page ? landingPlacement : undefined}
              selectedId={selectedBlock?.id}
              onSelect={(blockId) => setSelectedId(blockId === selectedId ? undefined : blockId)}
              onDelete={
                layout.pageCount > 1 || !isPageEmpty(layout, page)
                  ? () => setLayout(deletePage(layout, page))
                  : undefined
              }
            />
          ))}
          <Button
            variant="tile"
            onClick={() => setLayout({ ...layout, pageCount: layout.pageCount + 1 })}
          >
            + Add page
          </Button>
        </div>
        <div className={styles.side}>
          <div className={styles.actions}>
            {isBlank && (
              <Button changesData onClick={() => setLayout(getDefaultLayout(items, format))}>
                Use default layout
              </Button>
            )}
            <Button
              variant="warning"
              disabled={isBlank}
              confirmation={{
                title: `Clear the ${pageFormatLabels[format]} layout?`,
                message:
                  'All its pages become one blank page. The project itself, and the layout for other paper, do not change.',
                confirmLabel: 'Clear layout',
                failureMessage: 'The layout could not be cleared. Try again.',
                onConfirm: async () => setLayout(blankLayout),
              }}
            >
              Clear layout
            </Button>
            <Button
              variant="primary"
              disabled={isBlank}
              isBusy={save.isPending}
              busyLabel="Making the PDF…"
              onClick={() => save.mutate()}
            >
              Export PDF
            </Button>
          </div>
          {save.isError && (
            <StatusMessage isError>
              {isOnline
                ? 'The PDF could not be made. Check your connection, then try again.'
                : 'The PDF could not be made, because it has something that is not saved on this device. Connect to the internet, then try again.'}
            </StatusMessage>
          )}
          <div className={selectedBlock ? `${styles.panel} ${styles.open}` : styles.panel}>
            {selectedBlock ? (
              <BlockPanel
                block={selectedBlock}
                isCut={cutIds.includes(selectedBlock.id)}
                layout={layout}
                grid={grid}
                onChange={setLayout}
                onClose={() => setSelectedId(undefined)}
              />
            ) : (
              <p className={styles.hint}>Click something on a page to move or resize it here.</p>
            )}
          </div>
        </div>
      </div>
    </DragDropProvider>
  )
}
