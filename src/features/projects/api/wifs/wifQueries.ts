import { queryOptions } from '@tanstack/react-query'
import { parseWif } from '../../../../services/wif/parseWif'
import { supabase } from '../../../../services/supabase/client'

/** The text of a WIF file. It never changes, so it is loaded once. */
export const wifTextQuery = (wifId: string) =>
  queryOptions({
    queryKey: ['wifs', wifId],
    queryFn: async ({ signal }) => {
      const { data } = await supabase
        .from('wifs')
        .select('wif_text')
        .eq('id', wifId)
        .abortSignal(signal)
        .single()
        .throwOnError()
      return data.wif_text
    },
    staleTime: Infinity,
  })

/** The draft in a WIF file. Only the text is kept, and is read again each time it is shown. */
export const draftQuery = (wifId: string) =>
  queryOptions({ ...wifTextQuery(wifId), select: parseWif })
