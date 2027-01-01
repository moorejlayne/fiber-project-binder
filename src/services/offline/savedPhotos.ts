import { getPhotoAddress } from '../supabase/client'

/**
 * The service worker also saves every photo it loads here, and answers from here first. See
 * config/pwa/progressiveWebApp.ts, which has the same name.
 */
const cacheName = 'photos'

/** A photo file saved on this device, if it is. */
export const readSavedPhoto = async (path: string) => {
  const response = await caches.match(getPhotoAddress(path), { cacheName })
  return response?.blob()
}

/** Saves a photo file, unless it is there already. getLink makes an address that works to load it. */
export const savePhoto = async (path: string, getLink: () => Promise<string>) => {
  const cache = await caches.open(cacheName)
  const address = getPhotoAddress(path)
  if (await cache.match(address)) return
  const response = await fetch(await getLink())
  if (!response.ok) throw new Error('The photo could not be loaded.')
  await cache.put(address, response)
}

/** Removes the saved files of photos that are gone. */
export const removeOtherPhotos = async (pathsToKeep: string[]) => {
  const cache = await caches.open(cacheName)
  const addressesToKeep = new Set(pathsToKeep.map(getPhotoAddress))
  for (const { url } of await cache.keys()) if (!addressesToKeep.has(url)) await cache.delete(url)
}

export const removeSavedPhotos = () => caches.delete(cacheName)
