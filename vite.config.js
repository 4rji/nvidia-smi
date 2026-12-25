import { defineConfig } from 'vite'

// https://vitejs.dev/config/
export default defineConfig({
  base: './', // relative URLs: the build is opened from the app and from GitHub Pages
  server: { port: 5173, strictPort: true, watch: { ignored: ['**/src-tauri/**'] } }, // port used by tauri.conf.json
})
