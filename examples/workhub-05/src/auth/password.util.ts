import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const options = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }
const keyLength = 64

function derive(plain: string, salt: string, legacy = false): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(plain, salt, keyLength, legacy ? {} : options, (error, key) => {
      if (error) reject(error)
      else resolve(key)
    })
  })
}

export async function hashPassword(plain: string): Promise<string> {
  const salt = randomBytes(16).toString('hex')
  const key = await derive(plain, salt)
  return `scrypt-v2$${salt}$${key.toString('hex')}`
}

export async function verifyPassword(plain: string, stored: string): Promise<boolean> {
  const parts = stored.split('$')
  if (parts.length !== 3) return false
  const [version, salt, hex] = parts
  if (version !== 'scrypt-v2' && version !== 'scrypt') return false
  if (!salt || !/^[0-9a-f]{32}$/.test(salt)) return false
  if (!hex || !/^[0-9a-f]{128}$/.test(hex)) return false

  const expected = Buffer.from(hex, 'hex')
  const actual = await derive(plain, salt, version === 'scrypt')
  return timingSafeEqual(actual, expected)
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}
