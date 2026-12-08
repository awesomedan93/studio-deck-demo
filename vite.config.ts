import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  // Relative asset URLs work on both a custom domain and GitHub project pages.
  base: './',
  plugins: [react(), tailwindcss()],
})
