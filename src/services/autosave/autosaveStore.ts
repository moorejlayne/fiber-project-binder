export type SaveStatus = 'idle' | 'saving' | 'saved' | 'failed'

type Changes = Record<string, unknown>
type Save = (changes: Changes) => Promise<unknown>
type Entry = {
  /** Edits the database does not have yet. Replaced, never changed in place, so React sees it. */
  changes: Changes
  save: Save
  isSending: boolean
  hasFailed: boolean
  timer?: number
}

/** Long enough to type a few words in one request, short enough to feel immediate. */
const saveDelay = 800
const noChanges: Changes = {}

/**
 * Keeps edits until the database has them. Each record, such as one project, has a key and saves only
 * the fields that changed. Its saves run one at a time, so an older one can never land last.
 *
 * It lives above the pages, so edits survive leaving a page, and failed ones are still there on return.
 */
export const createAutosaveStore = () => {
  const entries = new Map<string, Entry>()
  const listeners = new Set<() => void>()
  let hasSaved = false

  const notify = () => listeners.forEach((listener) => listener())

  const send = async (key: string) => {
    const entry = entries.get(key)
    if (!entry || entry.isSending) return
    window.clearTimeout(entry.timer)
    const sentChanges = entry.changes
    entry.isSending = true
    entry.hasFailed = false
    notify()
    try {
      await entry.save(sentChanges)
      hasSaved = true
      // Keeps what was edited again while saving.
      entry.changes = Object.fromEntries(
        Object.entries(entry.changes).filter(([field, value]) => value !== sentChanges[field]),
      )
    } catch {
      entry.hasFailed = true
    }
    entry.isSending = false
    // The record can be forgotten while its save is on the way.
    if (entries.get(key) === entry && !entry.hasFailed) {
      if (Object.keys(entry.changes).length > 0) schedule(key, entry)
      else entries.delete(key)
    }
    notify()
  }

  const schedule = (key: string, entry: Entry) => {
    window.clearTimeout(entry.timer)
    entry.timer = window.setTimeout(() => void send(key), saveDelay)
  }

  const forget = (keyPrefix: string) => {
    for (const [key, entry] of entries)
      if (key.startsWith(keyPrefix)) {
        window.clearTimeout(entry.timer)
        entries.delete(key)
      }
    notify()
  }

  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },

    /** The unsaved edits of one record, to show in place of what was loaded. */
    getChanges: (key: string) => entries.get(key)?.changes ?? noChanges,

    /** One status for everything on screen. */
    getStatus: (): SaveStatus => {
      const allEntries = [...entries.values()]
      if (allEntries.some((entry) => entry.hasFailed)) return 'failed'
      if (allEntries.length > 0) return 'saving'
      return hasSaved ? 'saved' : 'idle'
    },

    /** Records edits and saves them soon. This also retries earlier edits to the record that failed. */
    change: (key: string, changes: Changes, save: Save) => {
      const entry = entries.get(key) ?? { changes, save, isSending: false, hasFailed: false }
      entry.changes = { ...entry.changes, ...changes }
      entry.save = save
      entry.hasFailed = false
      entries.set(key, entry)
      schedule(key, entry)
      notify()
    },

    /** Saves waiting edits now. Edits that failed are left for retry. */
    saveNow: () => {
      for (const [key, entry] of entries) if (!entry.hasFailed) void send(key)
    },

    retry: () => {
      for (const key of entries.keys()) void send(key)
    },

    /** Drops the edits of every record whose key starts like this, such as a deleted project's. */
    forget,
  }
}

export type AutosaveStore = ReturnType<typeof createAutosaveStore>
