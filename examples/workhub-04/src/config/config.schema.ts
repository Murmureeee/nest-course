import { z } from 'zod'

export const AppConfigSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_NAME: z.string().trim().min(1).default('workhub'),
  HOST: z.string().trim().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(0).max(65535).default(3000),
  DATABASE_URL: z
    .string()
    .trim()
    .startsWith('postgresql://', 'DATABASE_URL 必须以 postgresql:// 开头')
    .default('postgresql://workhub:workhub_dev_password@127.0.0.1:5432/workhub?schema=public'),
  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET 长度至少 32 个字符')
    .default('workhub-dev-only-jwt-secret-change-in-production-32chars'),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().min(60).max(86400).default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7),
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
