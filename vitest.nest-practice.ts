import { defineConfig } from 'vitest/config'
export default defineConfig({
  test: { include: ['exercises/phase-04/tests/*.test.ts'], testTimeout: 10000 },
})
