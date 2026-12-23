import { createTicketServer } from './starter/tickets.ts'
createTicketServer().listen(3101, '127.0.0.1', () =>
  console.log('http://127.0.0.1:3101/api/v1/tickets/1'),
)
