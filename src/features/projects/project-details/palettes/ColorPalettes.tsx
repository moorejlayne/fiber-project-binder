import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '../../../../components/button/Button'
import { CardTile } from '../../../../components/card/Card'
import { SortableCardGrid } from '../../../../components/card/SortableCards'
import { LoadingMessage } from '../../../../components/layout/messages/LoadingMessage'
import { StatusMessage } from '../../../../components/layout/messages/StatusMessage'
import { Section } from '../../../../components/section/Section'
import { paletteSaveKey, useAddPalette, useMovePalette } from '../../api/palettes/paletteMutations'
import { type Palette, palettesQuery } from '../../api/palettes/paletteQueries'
import { useSortedItems } from '../../api/useSortedItems'
import { type ProjectYarn, projectYarnsQuery } from '../../api/yarns/yarnQueries'
import { PaletteCard } from './PaletteCard'

/** Groups of colors to try together. */
export const ColorPalettes = ({ projectId }: { projectId: string }) => {
  const palettes = useQuery(palettesQuery(projectId))
  const yarns = useQuery(projectYarnsQuery(projectId))
  return (
    <Section title="Color palettes" level={3}>
      {(palettes.isLoadingError || yarns.isLoadingError) && (
        <StatusMessage isError>The palettes could not be loaded.</StatusMessage>
      )}
      {palettes.data && yarns.data ? (
        <PaletteCards projectId={projectId} palettes={palettes.data} yarns={yarns.data} />
      ) : (
        <LoadingMessage isQuiet />
      )}
    </Section>
  )
}

const PaletteCards = ({
  projectId,
  palettes,
  yarns,
}: {
  projectId: string
  palettes: Palette[]
  yarns: ProjectYarn[]
}) => {
  const [addedPaletteId, setAddedPaletteId] = useState<string>()
  const addPalette = useAddPalette(projectId, setAddedPaletteId)
  const movePalette = useMovePalette(projectId)
  const sortedPalettes = useSortedItems(palettes, ({ id }) => paletteSaveKey(projectId, id))

  return (
    <SortableCardGrid
      onMove={(oldIndex, newIndex) => movePalette(sortedPalettes, oldIndex, newIndex)}
    >
      {sortedPalettes.map((palette, index) => (
        <PaletteCard
          key={palette.id}
          projectId={projectId}
          palette={palette}
          yarns={yarns}
          index={index}
          isOnlyCard={sortedPalettes.length === 1}
          isNew={palette.id === addedPaletteId}
        />
      ))}
      <CardTile>
        <Button
          variant="tile"
          isBusy={addPalette.isPending}
          busyLabel="Adding…"
          onClick={() => addPalette.mutate(sortedPalettes)}
        >
          + Add palette
        </Button>
        {addPalette.isError && (
          <StatusMessage isError>The palette could not be added. Try again.</StatusMessage>
        )}
      </CardTile>
    </SortableCardGrid>
  )
}
