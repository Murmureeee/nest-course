import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common'

export function isPrismaErrorCode(error: unknown, code: string): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === code
}

export function rethrowPrismaError(error: unknown, conflictMessage: string): never {
  if (isPrismaErrorCode(error, 'P2002')) {
    throw new ConflictException(conflictMessage)
  }
  if (isPrismaErrorCode(error, 'P2003')) {
    throw new BadRequestException('关联记录不存在或受外键约束限制')
  }
  if (isPrismaErrorCode(error, 'P2025')) {
    throw new NotFoundException('目标记录不存在')
  }
  throw error
}
