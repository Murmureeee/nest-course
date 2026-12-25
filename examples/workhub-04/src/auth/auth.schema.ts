import { z } from 'zod'

export const RegisterSchema = z.object({
  name: z.string().trim().min(1, '姓名不能为空').max(50),
  email: z.string().trim().toLowerCase().pipe(z.email('邮箱格式不正确')),
  password: z.string().min(8, '密码长度至少 8 位').max(72),
})

export const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('邮箱格式不正确')),
  password: z.string().min(1, '请输入密码').max(72),
})

export const RefreshSchema = z.object({
  refreshToken: z.string().trim().min(16, 'refreshToken 格式无效'),
})

export type RegisterDto = z.output<typeof RegisterSchema>
export type LoginDto = z.output<typeof LoginSchema>
export type RefreshDto = z.output<typeof RefreshSchema>
