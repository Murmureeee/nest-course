import { BadRequestException, StandardSchemaValidationPipe } from '@nestjs/common'
import { z } from 'zod'

import { mark } from './access.js'

// #region form
export const Form = z.object({ title: z.string().trim().min(1).max(60) })
export type Submitted = z.input<typeof Form>
export type Clean = z.output<typeof Form>
export class InvalidForm extends Error {
  constructor(readonly errors: { field: string; code: string; message: string }[]) {
    super('字段错误')
  }
}
export const validation = new StandardSchemaValidationPipe({
  exceptionFactory(issues) {
    mark('invalid')
    return new InvalidForm(
      issues.map((issue) => {
        const field =
          issue.path?.map((part) => String(typeof part === 'object' ? part.key : part)).join('.') ||
          'body'
        return {
          field,
          code: field === 'title' ? 'INVALID_TITLE' : 'INVALID_BODY',
          message: '请检查书名和表单',
        }
      }),
    )
  },
})
// #endregion form
// #region number
export class BookNumber {
  transform(value: string) {
    if (!/^[1-9][0-9]*$/.test(value) || !Number.isSafeInteger(Number(value)))
      throw new BadRequestException()
    return Number(value)
  }
}
// #endregion number
