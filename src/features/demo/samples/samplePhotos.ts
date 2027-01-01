import { photoStorage } from '../../projects/api/photos/photoStorage'
import { getAccountId, uploadFile } from '../../projects/api/photos/photoMutations'
import { prepareImage } from '../../../services/images/prepareImage'

const imageModules = import.meta.glob<string>('./*.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
})

/** The address of each sample photo, by its name. A name has to be listed in is_demo_sample in the database too. */
export const samplePhotos = Object.entries(imageModules).map(([path, address]) => ({
  name: path.replace('./', '').replace('.jpg', ''),
  address,
}))

/**
 * Uploads the sample photos that the demo's storage does not have yet. That is all of them the first time, and
 * none later, because nobody can delete them there.
 */
export const uploadMissingSamplePhotos = async () => {
  const folder = `${await getAccountId()}/samples`
  const { data: storedFiles, error } = await photoStorage().list(folder)
  if (error) throw error
  const storedNames = storedFiles.map((file) => file.name)
  for (const { name, address } of samplePhotos) {
    const missingFiles = [
      { fileName: `${name}.jpg`, size: 'photo' as const },
      { fileName: `${name}-thumbnail.jpg`, size: 'thumbnail' as const },
    ].filter(({ fileName }) => !storedNames.includes(fileName))
    if (missingFiles.length === 0) continue
    const image = await prepareImage(await (await fetch(address)).blob())
    await Promise.all(
      missingFiles.map(({ fileName, size }) => uploadFile(`${folder}/${fileName}`, image[size])),
    )
  }
}
