import type { ReactNode } from 'react'
import { Swatch } from '../../../../components/swatch/Swatch'
import { Photo } from '../../photos/Photo'
import { DraftPreview } from '../../wifs/DraftPreview'
import type { ContentBlock } from '../content/contentTree'
import { describeBlock, type PrintedProject } from '../file/describeBlock'
import { BlockKind, type PageFormat } from '../layout/pageFormats'
import type { Placement } from '../layout/pdfLayout'
import styles from './BlockPreview.module.css'
import { ChartPreview } from './ChartPreview'

/** Shows what a block prints. Its text is larger than on paper, so that it can be read. */
export const BlockPreview = ({
  block,
  printed,
  format,
  placement,
}: {
  block: ContentBlock
  printed: PrintedProject
  format: PageFormat
  placement: Placement
}) => {
  const withLabel = (content: ReactNode) => (
    <span className={styles.block}>
      <span className={styles.label}>{block.label}</span>
      {content}
    </span>
  )
  switch (block.kind) {
    case BlockKind.image:
      return (
        <span className={styles.picture}>
          <Photo path={block.card.photo!.thumbnail_path} description="" />
        </span>
      )
    case BlockKind.wifPreview:
    case BlockKind.wifDrawdown:
      return withLabel(
        <span className={styles.picture}>
          <DraftPreview wifId={block.wif.id} description="" />
        </span>,
      )
    case BlockKind.wifThreading:
    case BlockKind.wifTreadling:
    case BlockKind.wifTieUp:
      return withLabel(<ChartPreview block={block} format={format} placement={placement} />)
    default: {
      const lines = describeBlock(block, printed)
      return (
        <span className={styles.text}>
          {lines.length === 0 && block.label}
          {lines.map(({ text, value, style, swatch }, index) => (
            <span key={index} className={styles.line} data-style={style}>
              {swatch && <Swatch hex={swatch} />}
              <span>{text}</span>
              {value && <span className={styles.value}>{value}</span>}
            </span>
          ))}
        </span>
      )
    }
  }
}
