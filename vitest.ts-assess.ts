import { defineConfig } from 'vitest/config'
export default defineConfig({
  test: { include: ['exercises/phase-03/tests/*.assessment.ts'], testTimeout: 10000 },
})
