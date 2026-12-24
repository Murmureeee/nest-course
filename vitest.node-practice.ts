import { defineConfig } from 'vitest/config'
export default defineConfig({
  test: { include: ['exercises/phase-02/tests/*.test.ts'], testTimeout: 10000 },
})
