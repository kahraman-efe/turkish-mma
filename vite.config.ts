import { defineConfig } from 'vitest/config';

// GitHub Pages adresi: https://kahraman-efe.github.io/turkish-mma/
// base './' sayesinde site hangi alt klasörde yayınlanırsa yayınlansın çalışır.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 900, // three.js tek başına ~550 kB
    rollupOptions: {
      input: {
        index: 'index.html',
        ekran: 'ekran.html',
        kumanda: 'kumanda.html',
        sensor: 'sensor.html',
        antrenman: 'antrenman.html',
      },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
