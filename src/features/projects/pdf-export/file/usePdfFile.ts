import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cleanFileName, downloadFile } from '../../../../services/files/downloadFile'
import { titleOrPlaceholder } from '../../projectLabels'
import type { PdfContent } from './makePdf'

/** The library that makes PDFs is large, so it is only loaded on this page. */
const loadPdfMaker = () => import('./makePdf')

/** Makes the PDF when asked to, and finds the blocks whose text it will cut off. */
export const usePdfFile = (content: PdfContent) => {
  const queryClient = useQueryClient()
  const save = useMutation({
    // Everything but large photos can be on this device, so this also works without a connection.
    networkMode: 'always',
    mutationFn: async () => {
      const { makePdf } = await loadPdfMaker()
      const title = titleOrPlaceholder(content.printed.project.title)
      downloadFile(await makePdf(content, queryClient), cleanFileName(`${title}.pdf`))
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
