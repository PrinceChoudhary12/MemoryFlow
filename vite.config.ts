import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import { pagesSupabaseOrigin, readAuthConfig } from './src/lib/authConfig.ts'

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const config = readAuthConfig(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY)
  const pages = mode === 'github-pages'
  const hosted = pages || process.env.MEMORYFLOW_REQUIRE_AUTH === '1'
  const validAuth = config && (!hosted || config.origin === pagesSupabaseOrigin)

  if (command === 'build' && process.env.MEMORYFLOW_REQUIRE_AUTH === '1' && !validAuth) {
    throw new Error('Deployment requires a validated Supabase project URL and browser key.')
  }

  const policy = [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    "img-src 'self' data:",
    `connect-src 'self'${validAuth ? ` ${config.origin}` : ''}`,
    "base-uri 'none'",
    "form-action 'none'",
    "object-src 'none'",
  ].join('; ')

  return {
    base: pages ? '/MemoryFlow/' : '/',
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(validAuth ? config.origin : ''),
      'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(validAuth ? config.key : ''),
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'production-content-security-policy',
        apply: 'build',
        transformIndexHtml: {
          order: 'pre',
          handler: (html) => html.replace(
            '<!-- production-csp -->',
            `<meta http-equiv="Content-Security-Policy" content="${policy}" />`,
          ),
        },
      },
    ],
  }
})
