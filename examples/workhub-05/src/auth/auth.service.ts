import { randomUUID } from 'node:crypto'

import { Injectable, UnauthorizedException } from '@nestjs/common'

import { rethrowPrismaError } from '../common/prisma-error.util.js'
import { TenantContextService } from '../common/tenant-context.js'
import { PrismaService } from '../prisma/prisma.service.js'
import type { LoginDto, RefreshDto, RegisterDto } from './auth.schema.js'
import { hashPassword, sha256Hex, verifyPassword } from './password.util.js'
import { TokenService } from './token.service.js'

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
    private readonly tenantContext: TenantContextService,
  ) {}

  async register(dto: RegisterDto) {
    const passwordHash = await hashPassword(dto.password)
    try {
      return await this.prisma.user.create({
        data: { name: dto.name, email: dto.email, passwordHash },
        select: { id: true, name: true, email: true, createdAt: true },
      })
    } catch (error) {
      rethrowPrismaError(error, '邮箱已被注册')
    }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { id: true, name: true, email: true, passwordHash: true },
    })
    if (!user || !(await verifyPassword(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('邮箱或密码错误')
    }
    const familyId = randomUUID()
    const { rawToken, expiresAt } = this.tokens.generateRefreshToken()
    await this.prisma.refreshSession.create({
      data: {
        userId: user.id,
        familyId,
        tokenHash: sha256Hex(rawToken),
        expiresAt,
      },
    })
    const tokens = await this.tokens.signAccessToken({ userId: user.id, email: user.email })
    return {
      user: { id: user.id, name: user.name, email: user.email },
      ...tokens,
      refreshToken: rawToken,
    }
  }

  async refresh(dto: RefreshDto) {
    const tokenHash = sha256Hex(dto.refreshToken)
    const session = await this.prisma.refreshSession.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        familyId: true,
        expiresAt: true,
        revokedAt: true,
        user: { select: { id: true, email: true } },
      },
    })

    if (!session) {
      throw new UnauthorizedException('刷新令牌无效')
    }

    // 同一次登录派生的刷新令牌使用同一个 familyId。
    if (session.revokedAt !== null) {
      await this.prisma.refreshSession.updateMany({
        where: { familyId: session.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      })
      throw new UnauthorizedException('检测到刷新令牌重放，这次登录的刷新令牌已撤销，请重新登录')
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('刷新令牌已过期，请重新登录')
    }

    const { rawToken, expiresAt } = this.tokens.generateRefreshToken()

    // 原子轮换：吊销旧令牌并签发同 familyId 的新令牌
    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.refreshSession.updateMany({
        where: { id: session.id, revokedAt: null, expiresAt: { gt: new Date() } },
        data: { revokedAt: new Date() },
      })
      if (updated.count === 0) {
        throw new UnauthorizedException('刷新令牌已被使用，请重新登录')
      }
      await tx.refreshSession.create({
        data: {
          userId: session.userId,
          familyId: session.familyId,
          tokenHash: sha256Hex(rawToken),
          expiresAt,
        },
      })
    })

    const { accessToken, expiresIn } = await this.tokens.signAccessToken({
      userId: session.user.id,
      email: session.user.email,
    })

    return { accessToken, expiresIn, refreshToken: rawToken }
  }

  async logout(dto: RefreshDto): Promise<void> {
    const tokenHash = sha256Hex(dto.refreshToken)
    await this.prisma.refreshSession.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    })
  }

  listMyTenants() {
    const { userId } = this.tenantContext.requireUser()
    return this.prisma.membership.findMany({
      where: { userId },
      select: {
        role: true,
        tenant: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: 'asc' },
    })
  }
}
