import { createClient } from "@supabase/supabase-js";

// Browser client uses the ANON key only — never the service role.
// RLS governs every direct call this client makes (Realtime, Storage).
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  {
    auth: { persistSession: true, autoRefreshToken: true },
  },
);
