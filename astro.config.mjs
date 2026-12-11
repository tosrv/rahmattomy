// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://rahmattomy.com',
  output: 'server',
  trailingSlash: 'always',
  session: false,
  adapter: cloudflare({ imageService: 'passthrough' }),
  
  vite: {
    plugins: [tailwindcss()]
  },

  integrations: [sitemap()]
});