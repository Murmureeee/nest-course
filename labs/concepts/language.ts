type Profile = { name: string }

function readLater(user: Profile) {
  const snapshot = user.name
  return () => ({ snapshot, current: user.name })
}

if (process.argv.includes('--assert')) {
  const input: unknown = JSON.parse('{"name":42}')
  const declared = input as Profile
  console.log('断言后', typeof declared.name, declared.name)
  if (
    typeof input === 'object' &&
    input !== null &&
    'name' in input &&
    typeof input.name === 'string'
  ) {
    console.log(input.name.trim())
  } else {
    console.log('拒绝非字符串姓名')
  }
} else if (process.argv.includes('--nested')) {
  const profile = { owner: { name: 'Lin' } }
  const other = process.argv.includes('--copy-owner')
    ? { ...profile, owner: { ...profile.owner } }
    : { ...profile }
  other.owner.name = 'Bo'
  console.log('同一外层', profile === other, '同一 owner', profile.owner === other.owner)
  console.log('原来的姓名', profile.owner.name)
} else {
  const lin = { name: 'Lin' }
  const read = readLater(lin)
  const second = process.argv.includes('--copy') ? { ...lin } : lin
  second.name = 'Bo'
  console.log('同一对象', lin === second, read())
}
