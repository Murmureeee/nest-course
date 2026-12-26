import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts', 'graduation/bookmarks/tests/*.test.mjs'],
    testTimeout: 15000,
    hookTimeout: 30000,
  },
})
