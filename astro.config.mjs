// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';

// In dev, Astro rejects slashless URLs before they reach the Worker, which would
// break /api routes. Builds are not affected.
/** @type {import('astro').AstroIntegration} */
const allowApiInDev = {
  name: 'allow-api-in-dev',
  hooks: {
    'astro:config:setup': ({ command, updateConfig }) => {
      if (command === 'dev') updateConfig({ trailingSlash: 'ignore' });
    },
  },
};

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

  integrations: [sitemap(), allowApiInDev]
});