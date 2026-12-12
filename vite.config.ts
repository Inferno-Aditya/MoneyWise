import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  build: {
    license: { fileName: 'third-party-licenses.md' },
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'three-core', test: /three\.core\.js$/ }] } },
    },
  },
  plugins: [react()],
  test: { environment: 'jsdom', include: ['tests/**/*.test.{ts,tsx}'] },
})
