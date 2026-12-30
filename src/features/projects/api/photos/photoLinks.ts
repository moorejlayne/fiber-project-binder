import { queryOptions } from '@tanstack/react-query'
import { photoStorage } from './photoStorage'

const secondsPerDay = 24 * 60 * 60

type Request = { path: string; resolve: (link: string) => void; reject: (error: Error) => void }
let waitingRequests: Request[] = []

const sendRequests = async () => {
  const requests = waitingRequests
  waitingRequests = []
  const { data, error } = await photoStorage().createSignedUrls(
    requests.map((request) => request.path),
    secondsPerDay,
  )
  for (const { path, resolve, reject } of requests) {
    const link = data?.find((file) => file.path === path)?.signedUrl
    if (link) resolve(link)
    else reject(error ?? new Error('The photo is missing.'))
  }
}

/** Photos on a page ask for their links at the same moment, so this combines them in one request. */
const requestLink = (path: string) =>
  new Promise<string>((resolve, reject) => {
    if (waitingRequests.length === 0) window.setTimeout(() => void sendRequests())
    waitingRequests.push({ path, resolve, reject })
  })

/**
 * A temporary link to a photo, which is otherwise private. A new link makes the browser download the
 * photo again, so each one is kept for half the day that it works.
 */
export const photoLinkQuery = (path: string) =>
  queryOptions({
    queryKey: ['photoLinks', path],
    queryFn: () => requestLink(path),
    staleTime: (secondsPerDay / 2) * 1000,
    gcTime: (secondsPerDay / 2) * 1000,
  })
