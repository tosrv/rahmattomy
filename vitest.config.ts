import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: { environment: 'node', include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'seed/**/*.test.ts', 'cms/**/*.test.{ts,tsx}'] },
});
