import { z } from 'zod'

export const TicketStatusSchema = z.enum(['open', 'in_progress', 'resolved', 'closed'])
export const TicketPrioritySchema = z.enum(['low', 'medium', 'high'])

export const CreateTicketSchema = z.object({
  title: z.string().trim().min(2, '标题至少 2 个字符').max(100),
  description: z.string().trim().max(500).default(''),
  priority: TicketPrioritySchema.default('medium'),
})

export const UpdateTicketSchema = z.object({
  title: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  priority: TicketPrioritySchema.optional(),
  status: TicketStatusSchema.optional(),
})

export const ListTicketsQuerySchema = z.object({
  status: TicketStatusSchema.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

export type CreateTicketDto = z.output<typeof CreateTicketSchema>
export type UpdateTicketDto = z.output<typeof UpdateTicketSchema>
export type ListTicketsQuery = z.output<typeof ListTicketsQuerySchema>
