// src/config/config.schema.ts
import { z } from 'zod'

export const AppConfigSchema = z.object({
  NOTIFY_URL: z.url({ protocol: /^https?$/ }).optional(),
  OVERDUE_SECONDS: z.coerce.number().int().positive().default(3600),
  BROWSER_ORIGIN: z.url({ protocol: /^https?$/ }).default('http://127.0.0.1:15173'),
  WORKER_ENABLED: z.stringbool().default(true),
  REDIS_HOST: z.string().trim().min(1).default('127.0.0.1'),
  REDIS_PORT: z.coerce.number().int().min(1).max(65535).default(6379),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_NAME: z.string().trim().min(1).default('workhub'),
  HOST: z.string().trim().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(0).max(65535).default(3000),
  DATABASE_URL: z
    .string()
    .trim()
    .startsWith('postgresql://', 'DATABASE_URL 必须以 postgresql:// 开头'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET 长度至少 32 个字符'),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().min(60).max(86400).default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7),
  REQUEST_TIMEOUT_MS: z.coerce.number().int().min(50).max(60000).default(5000),
})

export type AppConfig = z.output<typeof AppConfigSchema>

export function parseAppConfig(raw: Record<string, string | undefined>): AppConfig {
  const result = AppConfigSchema.safeParse(raw)
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ')
    throw new Error(`环境变量配置无效：${details}`)
  }
  return result.data
}
