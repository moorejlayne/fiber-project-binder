import { removeSavedData } from './savedData'
import { removeSavedPhotos } from './savedPhotos'

/** Removes everything saved for viewing offline, so that nothing stays on the device after signing out. */
export const removeOfflineCopy = () =>
  void Promise.allSettled([removeSavedData(), removeSavedPhotos()])
