import { checkPublicInputs } from './scripts/read-library.ts'
import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import tailwindcss from '@tailwindcss/vite'

checkPublicInputs()

export default defineConfig({
  site: 'https://lwclick.github.io',
  base: process.env.SITE_BASE || '/',
  trailingSlash: 'always',
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
  devToolbar: { enabled: false },
})
