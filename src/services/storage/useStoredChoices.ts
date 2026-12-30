import { useState } from 'react'

/**
 * State for choices from a fixed set, kept in the browser: localStorage keeps them between visits, and
 * sessionStorage until the tab closes. Stored text that is not one of the choices is ignored, since an
 * older version of the app may have written it.
 */
export const useStoredChoices = <Choice extends string>(
  storage: Storage,
  key: string,
  allChoices: Record<string, Choice>,
) => {
  const [choices, setChoices] = useState(() => {
    const storedChoices = storage.getItem(key)?.split(',') ?? []
    return Object.values(allChoices).filter((choice) => storedChoices.includes(choice))
  })
  const storeChoices = (newChoices: Choice[]) => {
    storage.setItem(key, newChoices.join(','))
    setChoices(newChoices)
  }
  return [choices, storeChoices] as const
}

/** Adds a choice, or takes it away if it is already there. */
export const toggleChoice = <Choice>(choices: Choice[], choice: Choice) =>
  choices.includes(choice) ? choices.filter((other) => other !== choice) : [...choices, choice]
