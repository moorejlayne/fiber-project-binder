import type { Database, Enums } from '../services/supabase/database.types'

/**
 * The shape of an enum that has exactly the choices the database has. The migrations define those,
 * and the build fails if a file in this folder is missing one or has one too many.
 */
export type DatabaseEnum<Name extends keyof Database['public']['Enums']> = {
  [Choice in Enums<Name>]: Choice
}
