import { useState } from 'react'
import { Button } from '../../../../../components/button/Button'
import { Dialog } from '../../../../../components/dialog/Dialog'
import type { Card } from '../../../api/cardQueries'
import type { Project } from '../../../api/projectQueries'
import { useWeavingDetails } from '../../../api/projectSaving'
import { compareNumbers, isBlank, type WifNumber } from './wifNumbers'

const labels: Record<WifNumber['field'], string> = {
  shafts: 'Shafts',
  total_ends: 'Total ends',
  picks_per_project: 'Picks per project',
}

const sizeLabels: Partial<Record<WifNumber['field'], string>> = {
  total_ends: 'width on the loom',
  picks_per_project: 'length on the loom',
}

/** Copies a WIF's shafts, ends and picks to the project. Asks first if that replaces what was typed. */
export const WifNumbersButton = ({
  wif,
  project,
}: {
  wif: NonNullable<Card['wif']>
  project: Project
}) => {
  const { details, change } = useWeavingDetails(project)
  const [isAsking, setIsAsking] = useState(false)
  const numbers = compareNumbers(wif, details)
  const blankNumbers = numbers.filter(isBlank)
  const typedNumbers = numbers.filter((number) => !isBlank(number))

  const use = (chosenNumbers: WifNumber[]) => {
    change(Object.assign({}, ...chosenNumbers.map(({ changes }) => changes)))
    setIsAsking(false)
  }

  return (
    <>
      <Button
        variant="tertiary"
        changesData
        disabled={numbers.length === 0}
        onClick={() => (typedNumbers.length > 0 ? setIsAsking(true) : use(numbers))}
      >
        {numbers.length === 0 ? 'Numbers are in project' : 'Use numbers in project'}
      </Button>
      {isAsking && (
        <Dialog
          title="Replace what you typed?"
          onClose={() => setIsAsking(false)}
          actions={
            <>
              <Button onClick={() => setIsAsking(false)}>Cancel</Button>
              {blankNumbers.length > 0 && (
                <Button changesData onClick={() => use(blankNumbers)}>
                  Only fill blanks
                </Button>
              )}
              <Button variant="warning" onClick={() => use(numbers)}>
                Replace
              </Button>
            </>
          }
        >
          <p>The project already has other numbers than {wif.filename}:</p>
          <ul>
            {typedNumbers.map(({ field, current, isCalculated, next }) => (
              <li key={field}>
                {labels[field]}: {isCalculated ? (current ?? 'not known yet') : current} → {next}
                {isCalculated && `. This clears the ${sizeLabels[field]} you typed.`}
              </li>
            ))}
          </ul>
        </Dialog>
      )}
    </>
  )
}
