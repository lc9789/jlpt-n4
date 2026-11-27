import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages project site: https://lc9789.github.io/jlpt-n4/
export default defineConfig({
  plugins: [react()],
  base: '/jlpt-n4/',
})
