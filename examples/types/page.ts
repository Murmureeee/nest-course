function page<T extends { id: string }>(rows: readonly T[], number: number, size: number) {
  if (
    !Number.isSafeInteger(number) ||
    !Number.isSafeInteger(size) ||
    number < 1 ||
    size < 1 ||
    size > 100 ||
    !Number.isSafeInteger(number * size)
  )
    throw new RangeError('页码或条数')
  const start = (number - 1) * size
  const items = rows.slice(start, start + size)
  return {
    items,
    pagination: {
      page: number,
      pageSize: size,
      total: rows.length,
      totalPages: Math.ceil(rows.length / size),
    },
  }
}
const users = [
  { id: '1', name: 'Lin' },
  { id: '2', name: 'Mei' },
]
const result = page(users, 2, 1)
console.log(result.items[0]?.name ?? '空页', result.pagination)
console.log(page([{ id: 'A', price: 5 }], 1, 1).items[0]?.price)
