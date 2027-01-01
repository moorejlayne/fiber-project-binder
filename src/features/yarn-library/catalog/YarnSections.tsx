import { Fragment, type ReactNode, useDeferredValue, useState } from 'react'
import { CardGrid } from '../../../components/card/Card'
import { ChipGroup } from '../../../components/chips/ChipGroup'
import { TextField } from '../../../components/field/Field'
import { StatusMessage } from '../../../components/layout/messages/StatusMessage'
import { Section } from '../../../components/section/Section'
import { Fiber } from '../../../enums/fiber'
import { YarnOrigin } from '../../../enums/yarnOrigin'
import { toggleChoice, useStoredChoices } from '../../../services/storage/useStoredChoices'
import { fiberLabels } from '../../projects/projectLabels'
import type { LibraryYarn } from '../api/libraryQueries'
import { groupByLine } from '../groupByLine'
import { listBrands } from './listBrands'
import { matchesYarn } from './matchesYarn'
import styles from './YarnSections.module.css'

type RenderYarn = (yarn: LibraryYarn, isLineShown: boolean) => ReactNode

/** The catalog and the custom yarns, with a search and a fiber filter for both. Leaves out deleted yarns. */
export const YarnSections = ({
  yarns: allYarns,
  renderYarn,
  addCustomYarn,
}: {
  yarns: LibraryYarn[]
  /** Makes the list item for a yarn. The line is not shown if it is the title above. */
  renderYarn: RenderYarn
  /** Goes after the custom yarns, which are otherwise left out when there are none. */
  addCustomYarn?: ReactNode
}) => {
  const yarns = allYarns.filter(({ hidden_at }) => !hidden_at)
  const [search, setSearch] = useState('')
  // Typing stays quick while many cards are drawn.
  const shownSearch = useDeferredValue(search.trim())
  const [fibers, setFibers] = useStoredChoices(sessionStorage, 'yarnLibrary.filter.fiber', Fiber)
  const shownYarns = yarns.filter((yarn) => matchesYarn(yarn, shownSearch, fibers))
  const customYarns = shownYarns.filter(({ origin }) => origin === YarnOrigin.custom)
  const catalog = shownYarns.filter(({ origin }) => origin === YarnOrigin.default)
  const isCatalogEmpty = !yarns.some(({ origin }) => origin === YarnOrigin.default)

  return (
    <>
      <div className={styles.controls}>
        <TextField
          label="Search"
          isStored={false}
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
      {catalog.length > 0 && (
        <Catalog yarns={catalog} isSearching={shownSearch !== ''} renderYarn={renderYarn} />
      )}
      {(customYarns.length > 0 || addCustomYarn) && (
        <CustomYarns yarns={customYarns} renderYarn={renderYarn}>
          {addCustomYarn}
        </CustomYarns>
      )}
    </>
  )
}

/** Catalog yarns by brand and line. Lines are closed until opened, or until a search finds something. */
const Catalog = ({
  yarns,
  isSearching,
  renderYarn,
}: {
  yarns: LibraryYarn[]
  isSearching: boolean
  renderYarn: RenderYarn
}) => {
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
                    <Fragment key={yarn.id}>{renderYarn(yarn, false)}</Fragment>
                  ))}
                </CardGrid>
              </Section>
            ))}
        </Section>
      ))}
    </Section>
  )
}

/** Custom yarns by brand, always open. */
const CustomYarns = ({
  yarns,
  renderYarn,
  children,
}: {
  yarns: LibraryYarn[]
  renderYarn: RenderYarn
  children: ReactNode
}) => (
  <Section title={`Custom yarns (${yarns.length.toLocaleString()})`}>
    {[...new Set(yarns.map(({ brand }) => brand))].map((brand) => (
      <Section key={brand} level={3} title={brand || 'No brand'}>
        <CardGrid isCompact>
          {yarns
            .filter((yarn) => yarn.brand === brand)
            .map((yarn) => (
              <Fragment key={yarn.id}>{renderYarn(yarn, true)}</Fragment>
            ))}
        </CardGrid>
      </Section>
    ))}
    {children}
  </Section>
)
