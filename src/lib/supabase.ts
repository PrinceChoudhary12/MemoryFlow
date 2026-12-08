import { createClient } from '@supabase/supabase-js';
import { pagesSupabaseOrigin, readAuthConfig } from './authConfig';

const config = readAuthConfig(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
);

const validConfig = config && (
  import.meta.env.MODE !== 'github-pages' || config.origin === pagesSupabaseOrigin
);

export const supabase = validConfig
  ? createClient(config.origin, config.key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: () => window.location.pathname === import.meta.env.BASE_URL,
      },
      global: {
        fetch: (input, init) => globalThis.fetch(input, { ...init, redirect: 'error' }),
      },
    })
  : null;
