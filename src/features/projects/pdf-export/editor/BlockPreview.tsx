import type { ReactNode } from 'react'
import { Swatch } from '../../../../components/swatch/Swatch'
import { compareSortKeys } from '../../api/sortKeys'
import { Photo } from '../../photos/Photo'
import { DraftPreview } from '../../wifs/DraftPreview'
import type { ContentBlock } from '../content/contentTree'
import { BlockKind } from '../layout/pageFormats'
import styles from './BlockPreview.module.css'

/** Gives an idea of what a block prints. It is smaller than on paper, and less detailed. */
export const BlockPreview = ({ block }: { block: ContentBlock }) => {
  const withLabel = (content?: ReactNode) => (
    <span className={styles.block}>
      <span className={styles.label}>{block.label}</span>
      {content}
    </span>
  )
  switch (block.kind) {
    case BlockKind.note:
      return <span className={styles.note}>{block.card.body || block.label}</span>
    case BlockKind.image:
      return (
        <span className={styles.picture}>
          <Photo path={block.card.photo!.thumbnail_path} description="" />
        </span>
      )
    case BlockKind.yarn:
      return withLabel(<Swatch hex={block.yarn.hex} />)
    case BlockKind.palette:
      return withLabel(
        <span className={styles.swatches}>
          {block.yarns
            .flatMap(({ hex, swatches }) =>
              swatches
                .filter(({ palette_id }) => palette_id === block.palette.id)
                .map(({ sort_key }) => ({ id: hex, hex, sort_key })),
            )
            .sort(compareSortKeys)
            .map(({ hex, sort_key }) => (
              <Swatch key={sort_key} hex={hex} />
            ))}
        </span>,
      )
    case BlockKind.wifPreview:
    case BlockKind.wifDrawdown:
      return withLabel(
        <span className={styles.picture}>
          <DraftPreview wifId={block.wif.id} description="" />
        </span>,
      )
    default:
      return withLabel()
  }
}
