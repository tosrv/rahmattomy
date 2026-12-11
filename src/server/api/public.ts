import { Hono } from 'hono';

export const publicApi = new Hono<{ Bindings: Env }>();

publicApi.get('/health', (c) => c.json({ status: 'ok' }));
