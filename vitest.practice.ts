import { defineConfig } from 'vitest/config'
export default defineConfig({
  test: { include: ['exercises/phase-01/**/*.test.ts'], testTimeout: 10000 },
})
