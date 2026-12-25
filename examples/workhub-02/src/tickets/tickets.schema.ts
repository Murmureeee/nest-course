import { z } from 'zod'

export const TicketStatusSchema = z.enum(['open', 'in_progress', 'resolved', 'closed'])
export const TicketPrioritySchema = z.enum(['low', 'medium', 'high'])

export type TicketStatus = z.output<typeof TicketStatusSchema>
export type TicketPriority = z.output<typeof TicketPrioritySchema>

export const CreateTicketSchema = z.object({
  title: z.string().trim().min(2, '标题至少 2 个字符').max(100, '标题最多 100 个字符'),
  description: z.string().trim().max(500).default(''),
  priority: TicketPrioritySchema.default('medium'),
  assigneeId: z.string().trim().min(1).optional(),
})

export const UpdateTicketSchema = z.object({
  title: z.string().trim().min(2, '标题至少 2 个字符').max(100).optional(),
  description: z.string().trim().max(500).optional(),
  priority: TicketPrioritySchema.optional(),
  status: TicketStatusSchema.optional(),
})

export const ClaimTicketSchema = z.object({
  assigneeId: z.string().trim().min(1, '必须指定领取人编号'),
})

export const ListTicketsQuerySchema = z.object({
  status: TicketStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
})

export type CreateTicketDto = z.output<typeof CreateTicketSchema>
export type UpdateTicketDto = z.output<typeof UpdateTicketSchema>
export type ClaimTicketDto = z.output<typeof ClaimTicketSchema>
export type ListTicketsQuery = z.output<typeof ListTicketsQuerySchema>

export interface Ticket {
  id: string
  title: string
  description: string
  priority: TicketPriority
  status: TicketStatus
  assigneeId: string | null
  createdBy: string
  createdAt: string
}
