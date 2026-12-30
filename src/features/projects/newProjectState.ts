/** Passed along when opening a project that was just created, so that its page starts with the details open. */
export const newProjectState = { isNewProject: true }

export const isNewProjectState = (state: unknown) =>
  (state as Partial<typeof newProjectState> | null)?.isNewProject === true
