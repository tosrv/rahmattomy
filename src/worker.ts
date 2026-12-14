import { handle } from '@astrojs/cloudflare/handler';
import { createApp } from './server/app';

// The sign-in check is skipped only in `astro dev`, never in a built Worker.
export default createApp(handle, { devBypass: import.meta.env.DEV });
