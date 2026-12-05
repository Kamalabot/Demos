import { resolve } from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        inspector: resolve(import.meta.dirname, 'inspector.html'),
      },
    },
  },
});
