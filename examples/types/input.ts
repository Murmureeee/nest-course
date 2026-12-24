function hasName(value: unknown): value is { name: string } {
  return (
    typeof value === 'object' && value !== null && 'name' in value && typeof value.name === 'string'
  )
}
function label(text: string) {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return 'syntax'
  }
  if (!hasName(value)) return 'field'
  return value.name.trim() || 'empty'
}
for (const text of ['{"name":" Lin "}', 'null', '{"name":42}', '{', '{"name":" "}'])
  console.log(text, label(text))
