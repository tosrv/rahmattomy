import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
	root: import.meta.dirname,
	base: '/admin/',
	plugins: [react(), tailwindcss()],
	// Built into Astro's static output, so one deploy covers both apps.
	build: { outDir: '../dist/client/admin', emptyOutDir: true },
	server: { proxy: { '/api': 'http://localhost:4321' } },
});
