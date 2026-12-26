import { randomBytes } from 'node:crypto'

import { errors, jwtVerify, SignJWT } from 'jose'

const secret = randomBytes(32)
const issuer = 'course'
const audience = 'tickets'
const token = await new SignJWT({})
  .setProtectedHeader({ alg: 'HS256' })
  .setSubject('lin')
  .setIssuer(issuer)
  .setAudience(audience)
  .setIssuedAt()
  .setExpirationTime('5m')
  .sign(secret)

const members = new Map([
  ['acme/lin', 'agent'],
  ['nova/lin', 'member'],
])
const tickets = new Map([
  ['A', 'acme'],
  ['N', 'nova'],
])

async function canClaim(bearer: string, tenant: string, ticket: string) {
  if (!bearer) return '401 缺少身份'
  let subject: string | undefined
  try {
    const { payload } = await jwtVerify(bearer, secret, { issuer, audience, algorithms: ['HS256'] })
    subject = payload.sub
  } catch (error) {
    if (error instanceof errors.JOSEError) return '401 无效凭证'
    throw error
  }
  if (!subject) return '401 缺少身份'
  const role = members.get(tenant + '/' + subject)
  if (!role) return '403 非成员'
  if (!['owner', 'admin', 'agent'].includes(role)) return '403 角色不足'
  if (tickets.get(ticket) !== tenant) return '404 看不到这张工单'
  return '200 可以领取'
}

console.log('缺令牌', await canClaim('', 'acme', 'A'))
console.log('本人', await canClaim(token, 'acme', 'A'))
console.log('只改工单', await canClaim(token, 'acme', 'N'))
console.log('只改公司', await canClaim(token, 'nova', 'A'))
console.log('不是成员', await canClaim(token, 'desk', 'A'))
if (process.argv.includes('--change')) {
  members.set('nova/lin', 'agent')
  console.log('只提升 Nova 角色', await canClaim(token, 'nova', 'A'))
  console.log('换成 Nova 工单', await canClaim(token, 'nova', 'N'))
  members.delete('nova/lin')
  console.log('移除 Nova 成员', await canClaim(token, 'nova', 'N'))
}

members.set('acme/lin', 'member')
console.log('只改角色', await canClaim(token, 'acme', 'A'))
members.set('acme/lin', 'agent')
console.log('恢复角色', await canClaim(token, 'acme', 'A'))
