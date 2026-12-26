import type { Plan } from './plan.ts'
import { load, minimal } from './render.ts'

interface Manifest {
  scripts: Record<string, string>
  dependencies: Record<string, string>
  devDependencies: Record<string, string>
}

export function fillSlot(text: string, marker: string, value: string) {
  const parts = text.split(marker)
  if (parts.length !== 2) {
    throw new Error('请检查 src/features.ts 中的 ' + marker.trim() + '，应当恰好出现一次')
  }
  return parts.join(value)
}

export async function assemble(plan: Plan) {
  const files = await minimal(plan.name)
  const read = (path: string) => {
    const text = files.get(path)
    if (!text) throw new Error('模板缺少 ' + path)
    return text
  }
  const pkg = JSON.parse(read('package.json')) as Manifest
  const imports: string[] = []
  const modules: string[] = []
  const setup: string[] = []

  async function add(folder: string, names: string[]) {
    const extra = await load(folder, [...names, 'guide.md'])
    for (const [path, body] of extra) {
      const text = body.replaceAll('tiny-service', plan.name)
      if (path === 'guide.md') files.set('README.md', read('README.md') + '\n' + text)
      else files.set(path, text)
    }
  }
  function register(symbol: string, source: string) {
    imports.push('import { ' + symbol + " } from './" + source + ".js'")
    modules.push(symbol)
  }
  function append(path: string, text: string) {
    files.set(path, read(path).trimEnd() + '\n' + text + '\n')
  }
  if (plan.preset === 'standard') {
    await add('standard', [
      'src/notes.module.ts.tpl',
      'prisma.config.ts.tpl',
      'prisma/schema.prisma.tpl',
      'prisma/migrations/migration_lock.toml.tpl',
      'prisma/migrations/20260101000000_notes/migration.sql.tpl',
    ])
    register('NotesModule', 'notes.module')
    Object.assign(pkg.dependencies, {
      '@prisma/adapter-pg': '7.10.1',
      '@prisma/client': '7.10.1',
      pg: '8.23.1',
    })
    Object.assign(pkg.devDependencies, { prisma: '7.10.1', '@types/pg': '8.23.1' })
    Object.assign(pkg.scripts, {
      'db:migrate': 'prisma migrate deploy',
      build: 'prisma generate && tsc',
      typecheck: 'prisma generate && tsc --noEmit',
    })
    append('.gitignore', 'src/generated/prisma/')
    append('.env.example', 'DATABASE_URL=postgresql://user:replace_me@127.0.0.1:5432/notes')
    append('pnpm-workspace.yaml', "  '@prisma/engines': true\n  prisma: true")
  }
  if (plan.extras.includes('openapi')) {
    await add('openapi', ['src/openapi.ts.tpl'])
    imports.push("import { docs } from './openapi.js'")
    setup.push('docs(app)')
    Object.assign(pkg.dependencies, { '@nestjs/swagger': '12.2.0', '@fastify/static': '10.1.10' })
    append('pnpm-workspace.yaml', "  '@scarf/scarf': false")
  }
  if (plan.extras.includes('redis')) {
    await add('redis', ['src/cache.module.ts.tpl'])
    register('CacheModule', 'cache.module')
    pkg.dependencies['ioredis'] = '6.2.0'
    append('.env.example', 'REDIS_HOST=127.0.0.1\nREDIS_PORT=6379')
  }
  if (plan.extras.includes('bullmq')) {
    await add('bullmq', ['src/jobs.module.ts.tpl'])
    register('JobsModule', 'jobs.module')
    pkg.dependencies['bullmq'] = '6.9.1'
    append('pnpm-workspace.yaml', '  msgpackr-extract: false')
  }
  if (plan.extras.includes('docker')) {
    await add('docker', ['Dockerfile.tpl', '.dockerignore.tpl'])
  }

  files.set('package.json', JSON.stringify(pkg, null, 2) + '\n')
  let features = read('src/features.ts')
  features = fillSlot(features, '// @imports\n', imports.map((line) => line + '\n').join(''))
  features = fillSlot(features, '/* @modules */', modules.join(', '))
  features = fillSlot(features, '  // @setup\n', setup.map((call) => '  ' + call + '\n').join(''))
  files.set('src/features.ts', features)
  return files
}
