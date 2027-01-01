import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { titleOrPlaceholder } from '../../projectLabels'
import type { PdfContent } from './makePdf'

/** The library that makes PDFs is large, so it is only loaded on this page. */
const loadPdfMaker = () => import('./makePdf')

const download = (file: Blob, name: string) => {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = name
  link.click()
  // Some browsers read the file only after the click.
  window.setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}

/** Leaves out what some systems do not allow in the name of a file. */
const getFileName = (title: string) =>
  `${titleOrPlaceholder(title).replaceAll(/[\\/:*?"<>|\n]+/g, ' ')}.pdf`

/** Makes the PDF when asked to, and finds the blocks whose text it will cut off. */
export const usePdfFile = (content: PdfContent) => {
  const queryClient = useQueryClient()
  const save = useMutation({
    // Everything but large photos can be on this device, so this also works without a connection.
    networkMode: 'always',
    mutationFn: async () => {
      const { makePdf } = await loadPdfMaker()
      download(await makePdf(content, queryClient), getFileName(content.printed.project.title))
    },
  })
  const { data: cutFinder } = useQuery({
    queryKey: ['pdfCutFinder'],
    networkMode: 'always',
    queryFn: async () => ({ findCutBlocks: await (await loadPdfMaker()).makeCutFinder() }),
    staleTime: Infinity,
  })
  return { save, cutIds: cutFinder?.findCutBlocks(content) ?? [] }
}
