import { useDeferredValue, useState } from 'react'
import { Button } from '../../../components/button/Button'
import { CardGrid, CardTile } from '../../../components/card/Card'
import { ChipGroup } from '../../../components/chips/ChipGroup'
import { TextField } from '../../../components/field/Field'
import { StatusMessage } from '../../../components/layout/messages/StatusMessage'
import { Section } from '../../../components/section/Section'
import { Fiber } from '../../../enums/fiber'
import { YarnOrigin } from '../../../enums/yarnOrigin'
import { toggleChoice, useStoredChoices } from '../../../services/storage/useStoredChoices'
import { fiberLabels } from '../../projects/projectLabels'
import type { LibraryYarn } from '../api/libraryQueries'
import { YarnDialog } from '../editing/YarnDialog'
import { groupByLine } from '../groupByLine'
import { LibraryYarnCard } from './LibraryYarnCard'
import { matchesYarn } from './matchesYarn'
import styles from './YarnSections.module.css'

const listBrands = (yarns: LibraryYarn[]) => [...new Set(yarns.map(({ brand }) => brand))]

/** The catalog and the custom yarns, with a search and a fiber filter for both. */
export const YarnSections = ({ yarns }: { yarns: LibraryYarn[] }) => {
  const [search, setSearch] = useState('')
  // Typing stays quick while many cards are drawn.
  const shownSearch = useDeferredValue(search.trim())
  const [fibers, setFibers] = useStoredChoices(sessionStorage, 'yarnLibrary.filter.fiber', Fiber)
  const shownYarns = yarns.filter((yarn) => matchesYarn(yarn, shownSearch, fibers))
  const catalog = shownYarns.filter(({ origin }) => origin === YarnOrigin.default)
  const isCatalogEmpty = !yarns.some(({ origin }) => origin === YarnOrigin.default)

  return (
    <>
      <div className={styles.controls}>
        <TextField
          label="Search"
          value={search}
          onChange={setSearch}
          placeholder="Brand, line, color name or number"
        />
        <ChipGroup
          label="Fiber"
          choiceLabels={fiberLabels}
          pressedChoices={fibers}
          onPress={(fiber) => setFibers(toggleChoice(fibers, fiber))}
        />
      </div>
      {isCatalogEmpty && (
        <StatusMessage>
          The catalog is empty. Import a file of yarn colors to fill it.
        </StatusMessage>
      )}
      {yarns.length > 0 && shownYarns.length === 0 && (
        <StatusMessage>No yarns match.</StatusMessage>
      )}
      {catalog.length > 0 && <Catalog yarns={catalog} isSearching={shownSearch !== ''} />}
      <CustomYarns yarns={shownYarns.filter(({ origin }) => origin === YarnOrigin.custom)} />
    </>
  )
}

/** Catalog yarns by brand and line. Lines are closed until opened, or until a search finds something. */
const Catalog = ({ yarns, isSearching }: { yarns: LibraryYarn[]; isSearching: boolean }) => {
  const lines = groupByLine(yarns, (yarn) => yarn)
  return (
    <Section title={`Default catalog (${yarns.length.toLocaleString()})`}>
      {listBrands(yarns).map((brand) => (
        <Section key={brand} level={3} title={brand}>
          {lines
            .filter((group) => group.brand === brand)
            .map(({ key, line, items }) => (
              <Section
                // Starting or ending a search makes a new section, which opens or closes it.
                key={`${key} ${isSearching}`}
                level={4}
                title={`${line} (${items.length})`}
                isCollapsible
                isOpenAtFirst={isSearching}
              >
                <CardGrid isCompact>
                  {items.map((yarn) => (
                    <LibraryYarnCard key={yarn.id} yarn={yarn} />
                  ))}
                </CardGrid>
              </Section>
            ))}
        </Section>
      ))}
    </Section>
  )
}

/** Custom yarns by brand, always open, and a tile to add one. */
const CustomYarns = ({ yarns }: { yarns: LibraryYarn[] }) => {
  const [isAdding, setIsAdding] = useState(false)
  return (
    <Section title={`Custom yarns (${yarns.length.toLocaleString()})`}>
      {listBrands(yarns).map((brand) => (
        <Section key={brand} level={3} title={brand || 'No brand'}>
          <CardGrid isCompact>
            {yarns
              .filter((yarn) => yarn.brand === brand)
              .map((yarn) => (
                <LibraryYarnCard key={yarn.id} yarn={yarn} isLineShown />
              ))}
          </CardGrid>
        </Section>
      ))}
      <CardGrid isCompact>
        <CardTile>
          <Button variant="tile" onClick={() => setIsAdding(true)}>
            + Add custom yarn
          </Button>
        </CardTile>
      </CardGrid>
      {isAdding && <YarnDialog onClose={() => setIsAdding(false)} />}
    </Section>
  )
}
