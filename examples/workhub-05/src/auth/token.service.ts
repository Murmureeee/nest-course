import { randomBytes } from 'node:crypto'

import { Injectable, UnauthorizedException } from '@nestjs/common'
import { jwtVerify, SignJWT } from 'jose'

import type { AuthUser } from '../common/tenant-context.js'
import { AppConfigService } from '../config/config.service.js'

@Injectable()
export class TokenService {
  private readonly secret: Uint8Array
  private readonly accessTtlSeconds: number
  private readonly refreshTtlDays: number

  constructor(config: AppConfigService) {
    this.secret = new TextEncoder().encode(config.get('JWT_SECRET'))
    this.accessTtlSeconds = config.get('ACCESS_TOKEN_TTL_SECONDS')
    this.refreshTtlDays = config.get('REFRESH_TOKEN_TTL_DAYS')
  }

  async signAccessToken(user: AuthUser): Promise<{ accessToken: string; expiresIn: number }> {
    const accessToken = await new SignJWT({ email: user.email })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(user.userId)
      .setIssuer('workhub')
      .setAudience('workhub-api')
      .setIssuedAt()
      .setExpirationTime(`${this.accessTtlSeconds}s`)
      .sign(this.secret)

    return { accessToken, expiresIn: this.accessTtlSeconds }
  }

  async verifyAccessToken(token: string): Promise<AuthUser> {
    try {
      const { payload } = await jwtVerify(token, this.secret, {
        algorithms: ['HS256'],
        requiredClaims: ['exp', 'iat', 'sub'],
        issuer: 'workhub',
        audience: 'workhub-api',
      })
      if (typeof payload.sub !== 'string' || typeof payload['email'] !== 'string') {
        throw new UnauthorizedException('访问令牌载荷不完整')
      }
      return { userId: payload.sub, email: payload['email'] }
    } catch {
      throw new UnauthorizedException('访问令牌无效或已过期')
    }
  }

  generateRefreshToken(): { rawToken: string; expiresAt: Date } {
    const rawToken = randomBytes(32).toString('base64url')
    const expiresAt = new Date(Date.now() + this.refreshTtlDays * 24 * 60 * 60 * 1000)
    return { rawToken, expiresAt }
  }
}
