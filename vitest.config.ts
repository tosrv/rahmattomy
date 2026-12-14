import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	resolve: { alias: { '@': fileURLToPath(new URL('./cms/src', import.meta.url)) } },
	test: { environment: 'node', setupFiles: ['cms/src/test-setup.ts'], include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'seed/**/*.test.ts', 'cms/**/*.test.{ts,tsx}'] },
});
