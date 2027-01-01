import { useDraggable, useDroppable } from '@dnd-kit/react'
import type { CSSProperties } from 'react'
import { Button } from '../../../../components/button/Button'
import { TrashIcon } from '../../../../components/icon/TrashIcon'
import { useIsOnline } from '../../../../services/connection/useIsOnline'
import { titleOrPlaceholder } from '../../projectLabels'
import type { ContentBlock } from '../content/contentTree'
import type { PrintedProject } from '../file/describeBlock'
import { type PageFormat, pageSizes } from '../layout/pageFormats'
import { isPageEmpty, type PdfLayout, type Placement } from '../layout/pdfLayout'
import { getSectionHeadings, isBelowHeading } from '../layout/sectionHeadings'
import { BlockPreview } from './BlockPreview'
import { type CellData, type DraggedData, dragSensors } from './dragging'
import styles from './PageSheet.module.css'

const getArea = ({ column, row, columns, rows }: Omit<Placement, 'page'>): CSSProperties => ({
  gridArea: `${row + 1} / ${column + 1} / span ${rows} / span ${columns}`,
})

/** One page with its blocks, which can be dragged to other places and pages. */
export const PageSheet = ({
  format,
  layout,
  page,
  blocks,
  printed,
  cutIds,
  landingPlacement,
  selectedId,
  onSelect,
  onDelete,
}: {
  format: PageFormat
  layout: PdfLayout
  /** Counted from 0. */
  page: number
  /** Everything in the project that can be printed. */
  blocks: ContentBlock[]
  printed: PrintedProject
  /** The blocks whose text does not fit. */
  cutIds: string[]
  /** Where the dragged block would go. */
  landingPlacement?: Placement
  selectedId?: string
  onSelect: (blockId: string) => void
  /** Undefined for a page that has to stay. */
  onDelete?: () => void
}) => {
  const { columns, rows, width, height } = pageSizes[format]
  const pageNumber = page + 1
  const headings = getSectionHeadings(layout, pageSizes[format], blocks, page)
  const deletion = isPageEmpty(layout, page)
    ? { onClick: onDelete }
    : {
        confirmation: {
          title: `Delete page ${pageNumber}?`,
          message: 'What is on it is taken out of the PDF. The project itself does not change.',
          failureMessage: 'The page could not be deleted. Try again.',
          onConfirm: async () => onDelete?.(),
        },
      }

  return (
    <section aria-label={`Page ${pageNumber}`}>
      <div
        className={styles.sheet}
        style={
          {
            aspectRatio: `${width} / ${height}`,
            '--columns': columns,
            '--rows': rows,
          } as CSSProperties
        }
      >
        {Array.from({ length: columns * rows }, (_cell, index) => (
          <Cell
            key={index}
            page={page}
            column={index % columns}
            row={Math.floor(index / columns)}
            isBelowHeading={isBelowHeading(headings, { row: Math.floor(index / columns) })}
          />
        ))}
        {headings.map(({ label, ...place }) => (
          <h3 key={label} className={styles.heading} style={getArea({ ...place, rows: 1 })}>
            {label}
          </h3>
        ))}
        {blocks.map((block) => {
          const placement = layout.placements[block.id]
          return (
            placement?.page === page && (
              <PlacedBlock
                key={block.id}
                block={block}
                printed={printed}
                format={format}
                placement={placement}
                isBelowHeading={isBelowHeading(headings, placement)}
                isCut={cutIds.includes(block.id)}
                isSelected={block.id === selectedId}
                onSelect={() => onSelect(block.id)}
              />
            )
          )
        })}
        {landingPlacement && <div className={styles.landing} style={getArea(landingPlacement)} />}
        <div className={styles.footer}>
          <span>{titleOrPlaceholder(printed.project.title)}</span>
          <span>
            Page {pageNumber} of {layout.pageCount}
          </span>
        </div>
      </div>
      <div className={styles.controls}>
        {onDelete && (
          <Button variant="warning" icon={<TrashIcon />} {...deletion}>
            {`Delete page ${pageNumber}`}
          </Button>
        )}
      </div>
    </section>
  )
}

const Cell = ({ isBelowHeading, ...place }: CellData & { isBelowHeading: boolean }) => {
  const { ref } = useDroppable<CellData>({
    id: `${place.page}/${place.column}/${place.row}`,
    data: place,
  })
  return (
    <div
      ref={ref}
      className={styles.cell}
      style={getArea({ ...place, columns: 1, rows: 1 })}
      data-below-heading={isBelowHeading}
      data-cell={`${place.column},${place.row}`}
    />
  )
}

const PlacedBlock = ({
  block,
  printed,
  format,
  placement,
  isBelowHeading,
  isCut,
  isSelected,
  onSelect,
}: {
  block: ContentBlock
  printed: PrintedProject
  format: PageFormat
  placement: Placement
  isBelowHeading: boolean
  isCut: boolean
  isSelected: boolean
  onSelect: () => void
}) => {
  const { ref } = useDraggable<DraggedData>({
    id: `page/${block.id}`,
    data: { block },
    sensors: dragSensors,
    disabled: !useIsOnline(),
  })
  return (
    <div
      ref={ref}
      className={styles.block}
      data-below-heading={isBelowHeading}
      style={getArea(placement)}
    >
      <Button
        variant="choice"
        aria-label={block.label}
        aria-pressed={isSelected}
        onClick={onSelect}
      >
        <BlockPreview block={block} printed={printed} format={format} placement={placement} />
      </Button>
      {isCut && <span className={styles.cut}>Text cut off</span>}
    </div>
  )
}
