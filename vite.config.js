import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/student-distributions-in-d3-plus-react/',
  plugins: [react()],
})