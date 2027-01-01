/** What deleting a project asks first, from wherever it is deleted. */
export const confirmProjectDeletion = (title: string, onConfirm: () => Promise<unknown>) => ({
  title: `Delete “${title}”?`,
  message: 'Everything in this project is deleted too. This cannot be undone.',
  failureMessage: 'The project could not be deleted. Try again.',
  onConfirm,
})
