import { z } from 'zod'

export const CreateUserSchema = z.object({
  name: z.string().trim().min(1, '姓名不能为空').max(50, '姓名最多 50 个字符'),
  email: z.string().trim().toLowerCase().pipe(z.email('邮箱格式不正确')),
})

export type CreateUserDto = z.output<typeof CreateUserSchema>
