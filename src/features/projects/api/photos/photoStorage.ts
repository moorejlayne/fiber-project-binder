import { supabase } from '../../../../services/supabase/client'

/** The private place for photo files. Migrations create it and decide who can reach what. */
export const photoStorage = () => supabase.storage.from('photos')
