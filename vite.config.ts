import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
  },
  build:
    mode === 'laravel'
      ? {
          // `vite build --mode laravel`: build straight into the sibling Laravel
          // app's public/ so one deploy serves both. emptyOutDir:false keeps
          // Laravel's index.php/.htaccess/etc. intact. Requires ../api to exist.
          outDir: '../api/public',
          emptyOutDir: false,
        }
      : {
          // Default (e.g. Vercel): standalone SPA build into ./dist.
          outDir: 'dist',
        },
}))
