import { useDeferredValue, useState } from 'react'
import { ChipGroup } from '../../../components/chips/ChipGroup'
import { CardGrid } from '../../../components/card/Card'
import { TextField } from '../../../components/field/Field'
import { StatusMessage } from '../../../components/layout/messages/StatusMessage'
import { Section } from '../../../components/section/Section'
import { Fiber } from '../../../enums/fiber'
import { toggleChoice, useStoredChoices } from '../../../services/storage/useStoredChoices'
import { fiberLabels } from '../../projects/projectLabels'
import type { LibraryYarn } from '../api/libraryQueries'
import { groupByLine } from '../groupByLine'
import { LibraryYarnCard } from './LibraryYarnCard'
import { matchesYarn } from './matchesYarn'
import styles from './YarnCatalog.module.css'

/** The catalog by brand and line, with a search and a fiber filter. Lines are closed until opened. */
export const YarnCatalog = ({ yarns }: { yarns: LibraryYarn[] }) => {
  const [search, setSearch] = useState('')
  // Typing stays quick while many cards are drawn.
  const shownSearch = useDeferredValue(search.trim())
  const [fibers, setFibers] = useStoredChoices(sessionStorage, 'yarnLibrary.filter.fiber', Fiber)
  const shownYarns = yarns.filter((yarn) => matchesYarn(yarn, shownSearch, fibers))
  const isSearching = shownSearch !== ''
  const lines = groupByLine(shownYarns, (yarn) => yarn)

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
      {shownYarns.length === 0 && <StatusMessage>No yarns match.</StatusMessage>}
      {shownYarns.length > 0 && (
        <Section title={`Default catalog (${shownYarns.length.toLocaleString()})`}>
          {[...new Set(lines.map(({ brand }) => brand))].map((brand) => (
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
      )}
    </>
  )
}
