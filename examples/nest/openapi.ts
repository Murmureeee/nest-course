import { Controller, Get } from '@nestjs/common'
import { z } from 'zod'

import { PublicBook } from './books.js'
import { Form } from './validation.js'

const text = z.string().min(1)
const problem = z.object({
  type: text,
  title: text,
  status: z.number().int(),
  code: text,
  requestId: text,
})
const invalid = problem.extend({
  errors: z.array(z.object({ field: text, code: text, message: text })).min(1),
})
const header = { required: true, schema: { type: 'string', minLength: 1 } }
// #region response
function response(status: number, shape: z.ZodType) {
  const media = status < 400 ? 'application/json' : 'application/problem+json'
  return {
    description: 'HTTP ' + status,
    headers: {
      'X-Request-Id': header,
      ...(status === 201 ? { Location: header } : {}),
      ...(status === 401 ? { 'WWW-Authenticate': header } : {}),
    },
    content: { [media]: { schema: z.toJSONSchema(shape) } },
  }
}
// #endregion response
function failures(...statuses: number[]) {
  return Object.fromEntries(statuses.map((s) => [s, response(s, s === 422 ? invalid : problem)]))
}
@Controller()
export class Contract {
  @Get('openapi.json')
  document() {
    return {
      openapi: '3.1.1',
      info: { title: '书目', version: '1' },
      paths: {
        '/api/v1/health': {
          get: { responses: { 200: response(200, z.object({ status: z.literal('ok') })) } },
        },
        '/api/v1/books/{id}': {
          get: {
            parameters: [
              {
                name: 'id',
                in: 'path',
                required: true,
                schema: { type: 'string', pattern: '^[1-9][0-9]*$' },
              },
              { name: 'case', in: 'query', schema: { type: 'string' } },
            ],
            responses: { 200: response(200, PublicBook), ...failures(400, 404, 500) },
          },
        },
        '/api/v1/books': {
          post: {
            parameters: [
              {
                name: 'X-Demo-Role',
                in: 'header',
                required: true,
                schema: { type: 'string', enum: ['editor', 'reader'] },
              },
            ],
            requestBody: {
              required: true,
              content: { 'application/json': { schema: z.toJSONSchema(Form, { io: 'input' }) } },
            },
            responses: {
              201: response(201, PublicBook),
              ...failures(400, 401, 403, 409, 413, 415, 422, 500),
            },
          },
        },
      },
    }
  }
}
