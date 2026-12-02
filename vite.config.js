import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import path from 'node:path'

// GitHub Pages serves the site from https://jlx-design.github.io/Anatolearn/
// Override with VITE_BASE=/ when using a custom domain.
export default defineConfig({
  base: process.env.VITE_BASE || '/Anatolearn/',
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
});
