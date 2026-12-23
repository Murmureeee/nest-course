import { defineConfig } from 'vitest/config'
export default defineConfig({ test: { include: ['exercises/**/*.test.ts'], testTimeout: 10000 } })
