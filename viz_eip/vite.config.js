import { defineConfig } from 'vite';

/**
 * Multi-page Vite configuration for Viz EIP & Architectural Studio.
 */
export default defineConfig({
  base: './',
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    chunkSizeWarningLimit: 1400,
    rollupOptions: {
      input: {
        main: 'index.html',
        library: 'library.html',
      },
    },
  },
});
