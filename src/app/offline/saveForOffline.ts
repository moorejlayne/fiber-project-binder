import type { QueryClient } from '@tanstack/react-query'
import { cardsQuery } from '../../features/projects/api/cardQueries'
import { palettesQuery } from '../../features/projects/api/palettes/paletteQueries'
import { photoLinkQuery } from '../../features/projects/api/photos/photoLinks'
import { projectListQuery, projectQuery } from '../../features/projects/api/projectQueries'
import { wifTextQuery } from '../../features/projects/api/wifs/wifQueries'
import { projectYarnsQuery } from '../../features/projects/api/yarns/yarnQueries'
import { libraryQuery } from '../../features/yarn-library/api/libraryQueries'
import { removeOtherPhotos, savePhoto } from '../../services/offline/savedPhotos'

/** Loads everything a project page shows, and returns the cards with their files. */
const loadProject = async (queryClient: QueryClient, projectId: string, staleTime: number) => {
  const [cards] = await Promise.all([
    queryClient.fetchQuery({ ...cardsQuery(projectId), staleTime }),
    queryClient.fetchQuery({ ...projectQuery(projectId), staleTime }),
    queryClient.fetchQuery({ ...projectYarnsQuery(projectId), staleTime }),
    queryClient.fetchQuery({ ...palettesQuery(projectId), staleTime }),
  ])
  const wifIds = cards.flatMap(({ wif }) => wif?.id ?? [])
  await Promise.all(wifIds.map((wifId) => queryClient.fetchQuery(wifTextQuery(wifId))))
  return cards
}

/** Forgets what was loaded of projects and WIFs that are gone. */
const forgetOthers = (queryClient: QueryClient, key: string, idsToKeep: string[]) =>
  queryClient.removeQueries({
    predicate: ({ queryKey: [firstKey, id] }) =>
      firstKey === key && id !== undefined && !idsToKeep.includes(id as string),
    type: 'inactive',
  })

/**
 * Loads all projects, drafts, yarns and small photos that were not loaded since a moment, one project at a
 * time so that the page someone is on stays quick. Large photos are only saved once opened.
 */
export const saveForOffline = async (queryClient: QueryClient, since: number) => {
  const getStaleTime = () => Date.now() - since
  const projects = await queryClient.fetchQuery({ ...projectListQuery, staleTime: getStaleTime() })
  await queryClient.fetchQuery({ ...libraryQuery, staleTime: getStaleTime() })

  const cards: Awaited<ReturnType<typeof loadProject>> = []
  for (const { id } of projects) cards.push(...(await loadProject(queryClient, id, getStaleTime())))
  const photos = cards.flatMap(({ photo }) => photo ?? [])

  const projectIds = projects.map(({ id }) => id)
  const wifIds = cards.flatMap(({ wif }) => wif?.id ?? [])
  forgetOthers(queryClient, 'projects', projectIds)
  forgetOthers(queryClient, 'wifs', wifIds)
  await removeOtherPhotos(
    photos.flatMap(({ storage_path, thumbnail_path }) => [storage_path, thumbnail_path]),
  )

  // All at once, so that one request makes all the links. Browsers limit the downloads themselves.
  await Promise.all(
    photos.map(({ thumbnail_path }) =>
      savePhoto(thumbnail_path, () => queryClient.fetchQuery(photoLinkQuery(thumbnail_path))),
    ),
  )
}
