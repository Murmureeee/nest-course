import { z } from 'zod'

export const TicketStatusSchema = z.enum(['open', 'in_progress', 'resolved', 'closed'])
export const TicketPrioritySchema = z.enum(['low', 'medium', 'high'])

export const CreateTicketSchema = z.object({
  title: z.string().trim().min(2, '标题至少 2 个字符').max(100),
  description: z.string().trim().max(500).default(''),
  priority: TicketPrioritySchema.default('medium'),
  createdById: z.string().uuid('createdById 必须是合法 UUID'),
  assigneeId: z.string().uuid('assigneeId 必须是合法 UUID').optional(),
})

export const UpdateTicketSchema = z.object({
  title: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  priority: TicketPrioritySchema.optional(),
  status: TicketStatusSchema.optional(),
})

export const ClaimTicketSchema = z.object({
  assigneeId: z.string().uuid('assigneeId 必须是合法 UUID'),
})

export const ListTicketsOffsetQuerySchema = z.object({
  status: TicketStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
})

export const ListTicketsCursorQuerySchema = z.object({
  status: TicketStatusSchema.optional(),
  cursor: z.string().uuid('cursor 必须是合法 UUID').optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
})

export type CreateTicketDto = z.output<typeof CreateTicketSchema>
export type UpdateTicketDto = z.output<typeof UpdateTicketSchema>
export type ClaimTicketDto = z.output<typeof ClaimTicketSchema>
export type ListTicketsOffsetQuery = z.output<typeof ListTicketsOffsetQuerySchema>
export type ListTicketsCursorQuery = z.output<typeof ListTicketsCursorQuerySchema>
