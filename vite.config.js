import { defineConfig } from 'vite';

export default defineConfig({
  root: 'algo_runs',
  server: {
    port: 5173,
    open: false,
  },
  build: {
    outDir: '../dist/algo_runs',
    emptyOutDir: true,
  },
});
