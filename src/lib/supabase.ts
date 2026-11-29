import { createClient } from '@supabase/supabase-js'

// Publishable key is intended for client-side apps; database access is protected by RLS.
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)
  || 'https://warduymbxwgzzldcchwb.supabase.co'
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)
  || 'sb_publishable_KO0Fsc6IEIoqvbuy7_EfVg_XLSPKOBL'

export const supabase = createClient(url, key)
