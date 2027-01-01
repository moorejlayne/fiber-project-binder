/** Saves a file on the device, as if it was downloaded. */
export const downloadFile = (file: Blob, name: string) => {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = name
  link.click()
  // Some browsers read the file only after the click.
  window.setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}

/** Leaves out what some systems do not allow in the name of a file. */
export const cleanFileName = (name: string) => name.replaceAll(/[\\/:*?"<>|\n]+/g, ' ')
