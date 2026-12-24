// 菜谱用嵌套数组表达，只演示回到调用点，不负责解析令牌。
type Dish = { name: string; parts: Dish[] }
function print(dish: Dish, parents: string[]) {
  const path = [...parents, dish.name]
  console.log('进入', path.join('/'))
  for (const part of dish.parts) print(part, path)
  console.log('完成', dish.name)
}
print(
  {
    name: '早餐',
    parts: [
      { name: '面包', parts: [] },
      { name: '茶', parts: [] },
    ],
  },
  [],
)
const scores = new Map<string, number>()
scores.set('茶', 0)
console.log(scores.has('茶'), scores.get('茶'), ['茶', '水'].includes('茶'))
