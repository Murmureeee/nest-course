import { z } from 'zod'

export const RegisterSchema = z.object({
  name: z.string().trim().min(1).max(50),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8).max(72),
})
export const LoginSchema = RegisterSchema.pick({ email: true, password: true })
export type RegisterDto = z.output<typeof RegisterSchema>
export type LoginDto = z.output<typeof LoginSchema>

export const RefreshSchema = z.object({
  refreshToken: z.string().trim().min(16),
})
export type RefreshDto = z.output<typeof RefreshSchema>
