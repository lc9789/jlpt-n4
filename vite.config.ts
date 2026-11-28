import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base so the same build works on GitHub Pages and jsDelivr CDN
export default defineConfig({
  plugins: [react()],
  base: './',
})
