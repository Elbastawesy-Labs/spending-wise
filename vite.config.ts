import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
  },
  build: {
    // Build straight into the Laravel app's public/ so one deploy serves both.
    // emptyOutDir:false keeps Laravel's index.php/.htaccess/etc. intact.
    outDir: '../api/public',
    emptyOutDir: false,
  },
})
