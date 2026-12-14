import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
	root: import.meta.dirname,
	base: '/admin/',
	plugins: [react(), tailwindcss()],
	resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
	// Built into Astro's static output, so one deploy covers both apps.
	build: { outDir: '../dist/client/admin', emptyOutDir: true },
	server: {
		// The API checks that writes come from its own origin, as they do once deployed.
		proxy: Object.fromEntries(
			['/api', '/media', '/projects'].map((path) => [
				path,
				{ target: 'http://localhost:4321', changeOrigin: true, headers: { origin: 'http://localhost:4321' } },
			]),
		),
	},
});
