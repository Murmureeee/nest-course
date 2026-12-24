import { api, gh, graphql } from './github.ts'
import type { Entry } from './issues.ts'

const title = 'NestJS Full-Stack Engineering'
interface Field {
  id: string
  name: string
  databaseId: number
  options?: { id: string; name: string }[]
}
interface Board {
  id: string
  title: string
  url: string
  public: boolean
  closed: boolean
  viewerCanUpdate: boolean
  repositories: { nodes: { nameWithOwner: string }[] }
  items: { totalCount: number; nodes: { content: { id?: string } | null }[] }
  fields: { nodes: Field[] }
  views: { nodes: { id: string; name: string }[] }
}
function read(number: number) {
  const { viewer } = graphql<{ viewer: { projectV2: Board } }>(
    `
      query StudyBoard($number: Int!) {
        viewer {
          projectV2(number: $number) {
            id
            title
            url
            public
            closed
            viewerCanUpdate
            repositories(first: 100) {
              nodes {
                nameWithOwner
              }
            }
            items(first: 100) {
              totalCount
              nodes {
                content {
                  ... on Issue {
                    id
                  }
                }
              }
            }
            fields(first: 60) {
              nodes {
                ... on ProjectV2FieldCommon {
                  id
                  name
                  databaseId
                }
                ... on ProjectV2SingleSelectField {
                  options {
                    id
                    name
                  }
                }
              }
            }
            views(first: 20) {
              nodes {
                id
                name
              }
            }
          }
        }
      }
    `,
    { number },
  )
  const board = viewer.projectV2
  if (
    !board ||
    board.title !== title ||
    board.public !== false ||
    board.closed ||
    !board.viewerCanUpdate
  )
    throw new Error('看板需由当前用户持有、私有且可编辑')
  if (board.items.totalCount > board.items.nodes.length)
    throw new Error('看板已超过 100 项，请手动核对后添加')
  return board
}
function field(board: Board, name: string) {
  const f = board.fields.nodes.find((row) => row.name === name)
  if (!f) throw new Error('请核对看板字段 ' + name)
  return f
}
function configure(board: Board, owner: string, number: number) {
  const status = field(board, 'Status')
  const names = ['等待前置', '可开始', '进行中', '待验收', '已完成']
  const original = ['', 'Todo', 'In Progress', '', 'Done']
  if (!names.every((name) => status.options?.some((o) => o.name === name))) {
    if (!status.options?.every((opt) => original.includes(opt.name)))
      throw new Error('请先核对现有看板状态')
    const options = names.map((name, i) => ({
      name,
      color: ['GRAY', 'BLUE', 'YELLOW', 'PURPLE', 'GREEN'][i],
      description: name,
      id: status.options?.find((opt) => opt.name === original[i])?.id,
    }))
    graphql(
      'mutation ($input:UpdateProjectV2FieldInput!){updateProjectV2Field(input:$input){projectV2Field{...on ProjectV2FieldCommon{id}}}}',
      { input: { fieldId: status.id, singleSelectOptions: options } },
    )
  }
  const fields: [string, string, string[]?][] = [
    ['Priority', 'SINGLE_SELECT', ['P0', 'P1', 'P2']],
    ['Difficulty', 'SINGLE_SELECT', ['基础', '进阶', '困难', '挑战']],
    ['Estimated Hours', 'NUMBER'],
    ['Actual Hours', 'NUMBER'],
    ['Start Date', 'DATE'],
    ['Target Date', 'DATE'],
  ]
  for (const [name, dataType, values] of fields) {
    if (board.fields.nodes.some((f) => f.name === name)) continue
    const singleSelectOptions = values?.map((label, i) => ({
      name: label,
      color: ['BLUE', 'GREEN', 'ORANGE', 'PURPLE'][i],
      description: label,
    }))
    graphql(
      'mutation ($input:CreateProjectV2FieldInput!){createProjectV2Field(input:$input){projectV2Field{...on ProjectV2FieldCommon{id}}}}',
      { input: { projectId: board.id, name, dataType, singleSelectOptions } },
    )
  }
  const updated = read(number)
  const first = updated.views.nodes[0]
  if (first?.name === 'View 1') {
    graphql(
      'mutation ($input:UpdateProjectV2ViewInput!){updateProjectV2View(input:$input){projectV2View{id}}}',
      { input: { viewId: first.id, name: '学习看板', layout: 'BOARD_LAYOUT' } },
    )
  }
  const id = (name: string) => field(updated, name).databaseId
  const sort = [
    [id('Target Date'), 'asc'],
    [id('Priority'), 'asc'],
  ]
  const visible = [
    'Title',
    'Status',
    'Priority',
    'Difficulty',
    'Milestone',
    'Labels',
    'Estimated Hours',
    'Actual Hours',
    'Start Date',
    'Target Date',
  ].map(id)
  for (const view of [
    {
      name: '本周计划',
      layout: 'table',
      filter: 'is:open target-date:@today..@today+6',
      sort_by: sort,
      visible_fields: visible,
    },
    {
      name: '课程路线图',
      layout: 'roadmap',
      group_by: [id('Milestone')],
      sort_by: [
        [id('Start Date'), 'asc'],
        [id('Target Date'), 'asc'],
      ],
    },
    {
      name: '待验收任务',
      layout: 'table',
      filter: 'is:open status:"待验收"',
      sort_by: sort,
      visible_fields: visible,
    },
  ])
    if (!updated.views.nodes.some((v) => v.name === view.name))
      api('users/' + owner + '/projectsV2/' + number + '/views', view)
}
export function initialFields(task: Entry['task'], open: string[]) {
  return {
    Status: task.dependencies.some((id) => open.includes(id)) ? '等待前置' : '可开始',
    Priority: 'P0',
    Difficulty:
      task.id === 'COURSE-006' ? '基础' : task.labels.includes('type:assessment') ? '困难' : '进阶',
    'Estimated Hours': task.id === 'COURSE-009' ? 1.5 : task.phase === '02' ? 2 : 1,
  }
}
function addCard(board: Board, entry: Entry, open: string[]) {
  const values: Record<string, unknown> = {}
  const definitions: string[] = [],
    mutations: string[] = []
  for (const [name, value] of Object.entries(initialFields(entry.task, open))) {
    const f = field(board, name)
    const option = f.options?.find((o) => o.name === value)
    if (typeof value === 'string' && !option) throw new Error('看板缺少选项 ' + value)
    const key = 'v' + definitions.length
    values[key] = {
      projectId: board.id,
      fieldId: f.id,
      value: typeof value === 'number' ? { number: value } : { singleSelectOptionId: option?.id },
    }
    definitions.push('$' + key + ':UpdateProjectV2ItemFieldValueInput!')
    mutations.push(key + ':updateProjectV2ItemFieldValue(input:$' + key + '){projectV2Item{id}}')
  }
  const added = graphql<{ addProjectV2ItemById: { item: { id: string } } }>(
    'mutation ($input:AddProjectV2ItemByIdInput!){addProjectV2ItemById(input:$input){item{id}}}',
    { input: { projectId: board.id, contentId: entry.issue.node_id } },
  )
  for (const value of Object.values(values))
    Object.assign(value as object, { itemId: added.addProjectV2ItemById.item.id })
  graphql('mutation (' + definitions.join(',') + '){' + mutations.join(' ') + '}', values)
}
export function setupProject(owner: string, repo: string, entries: Entry[]) {
  const options = ['--owner', owner, '--format', 'json']
  const list = JSON.parse(gh(['project', 'list', '--limit', '1000', '--closed', ...options])) as {
    projects: { title: string; number: number }[]
    totalCount: number
  }
  const matches = list.projects.filter((p) => p.title === title)
  if (matches.length > 1 || list.totalCount > list.projects.length)
    throw new Error('请先核对同名看板，未自动新增')
  const existing = matches[0]
  const { number } =
    existing ??
    (JSON.parse(gh(['project', 'create', '--title', title, ...options])) as { number: number })
  let board = read(number)
  if (!existing) {
    gh(['project', 'link', String(number), '--owner', owner, '--repo', repo])
    board = read(number)
  }
  if (!board.repositories.nodes.some((r) => r.nameWithOwner === repo))
    throw new Error('同名看板未关联当前私有仓库，请核对后手动关联')
  if (!board.items.totalCount) {
    configure(board, owner, number)
    board = read(number)
  }
  const active = entries.filter((e) => e.issue.state === 'open')
  for (const entry of active) {
    if (!board.items.nodes.some((item) => item.content?.id === entry.issue.node_id))
      addCard(
        board,
        entry,
        active.map((e) => e.task.id),
      )
  }
  return board.url
}
