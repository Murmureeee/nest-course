import { defineConfig } from 'vitest/config'
export default defineConfig({
  test: { include: ['exercises/phase-01/tests/*.assessment.ts'], testTimeout: 10000 },
})
