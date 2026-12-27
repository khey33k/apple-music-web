import { createClient } from '@supabase/supabase-js';

// Public frontend Supabase config (protected by strict per-user Postgres RLS — never uses service_role)
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://eturcwpzerkjzqatorpm.supabase.co';
const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_rFLee4x7J6XciEoPYIxJWA_-PJSdx3I';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'rd_music_supabase_auth_v1',
  },
});
