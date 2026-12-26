import type { INestApplication } from '@nestjs/common'
import { SwaggerModule, type OpenAPIObject } from '@nestjs/swagger'

const string = { type: 'string' }

const claimed = {
  type: 'object',
  required: ['id', 'tenantId', 'assigneeId', 'status'],
  properties: {
    id: string,
    tenantId: string,
    assigneeId: string,
    status: { const: 'in_progress' },
  },
}

const problem = {
  type: 'object',
  required: ['type', 'title', 'status', 'detail', 'instance', 'requestId'],
  properties: {
    type: { const: 'https://workhub.example/problems/ticket-not-open' },
    title: string,
    status: { const: 409 },
    detail: string,
    instance: string,
    requestId: string,
  },
}

export const claimApi: OpenAPIObject = {
  openapi: '3.1.0',
  info: { title: 'WorkHub · 领取工单', version: '1.0.0' },
  components: { securitySchemes: { token: { type: 'http', scheme: 'bearer' } } },
  paths: {
    '/api/tickets/{id}/claim': {
      post: {
        operationId: 'claimTicket',
        security: [{ token: [] }],
        parameters: [
          { in: 'path', name: 'id', required: true, schema: string },
          { in: 'header', name: 'X-Tenant-Id', required: true, schema: string },
        ],
        responses: {
          200: { description: '已领取', content: { 'application/json': { schema: claimed } } },
          409: {
            description: '工单不可领取',
            content: { 'application/problem+json': { schema: problem } },
          },
        },
      },
    },
  },
}

export function mountDocs(app: INestApplication) {
  SwaggerModule.setup('docs', app, claimApi, {
    jsonDocumentUrl: 'openapi.json',
    raw: ['json'],
    swaggerOptions: { validatorUrl: null },
  })
}
