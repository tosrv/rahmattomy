import { env } from 'cloudflare:workers';
import { createDb } from './db/client';
import { createContent } from './services/content';

/**
 * Public content for Astro pages. Call it in page frontmatter and pass the results
 * to components: an error inside a component would send half a page.
 */
export const content = createContent(createDb(env.DB), () => new Date());
