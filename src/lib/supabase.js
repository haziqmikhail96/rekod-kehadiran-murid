import { createClient } from '@supabase/supabase-js'

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://fhbuqycpyhmziagkbbjt.supabase.co'

const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_QlixUmRQPJOhLnhQNC5lEA_GARSqQG_'

export const supabase = createClient(supabaseUrl, supabaseKey)
