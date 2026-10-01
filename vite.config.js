import { defineConfig } from 'vite';

export default defineConfig({
  // relative asset paths, so the build works at a domain root (Vercel, Netlify) and under a
  // sub-path (GitHub Pages at /personal-profile/) alike
  base: './',
  server: { port: 5173, host: true },
  build: { target: 'es2020', chunkSizeWarningLimit: 800 },
});
