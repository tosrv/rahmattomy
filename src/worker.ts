import { handle } from '@astrojs/cloudflare/handler';
import { createApp } from './server/app';

export default createApp(handle);
