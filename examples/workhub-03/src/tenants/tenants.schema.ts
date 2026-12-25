import { z } from 'zod'

export const MemberRoleSchema = z.enum(['owner', 'admin', 'agent', 'member'])

export const CreateTenantSchema = z.object({
  name: z.string().trim().min(2, '公司名称至少 2 个字符').max(60),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'slug 仅允许小写字母、数字和短横线')
    .min(2)
    .max(30),
  ownerUserId: z.string().uuid('ownerUserId 必须是合法 UUID'),
})

export const AddMemberSchema = z.object({
  userId: z.string().uuid('userId 必须是合法 UUID'),
  role: MemberRoleSchema.default('member'),
})

export type CreateTenantDto = z.output<typeof CreateTenantSchema>
export type AddMemberDto = z.output<typeof AddMemberSchema>
