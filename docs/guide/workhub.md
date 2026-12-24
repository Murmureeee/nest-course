# 从空目录开始 WorkHub

这是个人工程的公开边界。教材中的书目项目可以独立运行。仅使用已安装的本地工具、回环端口和假数据。先在个人课程副本根目录完成 [04.01](../courses/04/01.md) 的教学工程，勿在别人的工程上运行生成器。

## 第一次初始化 {#start}

1. 先跑 `pnpm practice:nest -t P401`，空白起点应该只选一项，报「待实现 createApp」。打开 exercises/phase-04/starter/target.ts 能看到它在等什么。已经有 apps/api 时先备份自己的代码，跳过生成，直接核对文件树。
2. 在根目录运行下一条命令。apps/api 必须是尚未使用的目标。这一步由你亲自完成。生成器不会下载包或初始化仓库。

```powershell
pnpm exec nest new api --directory apps/api --type esm --package-manager pnpm --skip-git --skip-install --skip-tests --skip-skills --no-observe --no-interactive
```

3. **先编辑这两个文件，改完再执行下一条 pnpm 命令。** apps/api 是工作区成员，`--skip-install` 只管本次生成。若紧接着在未修改的工作区执行 `pnpm exec`，pnpm 11 可能自动安装模板里的默认驱动和测试工具，离线时还会因缺少这些包而受阻。若已发生，核对下面两份配置后重新执行第 4 步。

   复用课程根包已锁定的 CLI、Nest、Fastify、Zod、RxJS 和 TS。用下列完整内容分别替换生成的 `apps/api/package.json` 和 `apps/api/tsconfig.json`。本机练习由根包提供依赖，不能只拷贝这个子目录到其他电脑。后续独立部署时应在子包声明运行依赖并重新锁定。其余生成说明、格式配置与课程不一致时，以根目录工具为准。

```json
{ "name": "@workhub/api", "private": true, "type": "module" }
```

```json
{
  "extends": "../../examples/tsconfig.emit.json",
  "compilerOptions": { "rootDir": "src", "outDir": "dist" },
  "include": ["src/**/*.ts"]
}
```

4. 新增 workspace 成员后在根目录跑一次 `pnpm install --offline` 更新自己的锁文件。CLI 默认格式和 lint 选项与课程有差异。第一次先用 `pnpm exec oxfmt --write apps/api` 整理生成文件，检查时显式传根目录的 lint 配置。生成器写的入口仍要自己改。按 [04.01](../courses/04/01.md) 中的职责拆分，让 app.ts 创建应用，main.ts 导入 `./app.js`、等待并监听回环地址。测试不启动 main。文件分布如下，业务文件按需添加。

```text
apps/api/
  package.json   tsconfig.json
  src/app.ts              导出 createApp
  src/main.ts             手动启动，建议 127.0.0.1:3104
  src/app.module.ts       总模块，接入你的用户模块
  dist/app.js             由 tsc 生成，测试入口
  dist/main.js            由 tsc 生成，手动入口
```

5. 工厂返回 Promise，里面是还没调用 listen 的 NestFastifyApplication。比照 `examples/nest/app.ts`，在 create 选项中设 `abortOnError: false`，让启动错误传回测试。工厂接收记录函数 write，手动启动时可默认为 console.log。下面只是对调用者的类型承诺，方法体和业务由你写。第一个练习可先保留未用的回调。

```ts
type Entry = { id: string; step: string; ms?: number; actor?: string }
type Factory = (write: (entry: Entry) => void) => Promise<NestFastifyApplication>
```

6. 根目录依次执行 `pnpm exec tsc -p apps/api` 和 `node apps/api/dist/main.js`。用另一个终端请求，改代码先 Ctrl+C，再编译、启动。只做测试时不必手动开服务。`pnpm practice:nest -t P401` 先编译再创建、关闭应用。若根目录课程自检通过，仍需单验个人工程。新增的业务源码用 `pnpm exec oxlint --type-aware --config .oxlintrc.json apps/api/src` 和 `pnpm exec oxfmt --check apps/api/src` 检查，按需运行 `pnpm exec oxfmt --write apps/api/src` 做格式化。

## 每次只交付一种观察结果 {#api}

根目录以 `pnpm practice:nest -t P402` 为例，替换最后的选择词。每项独立新建应用，失败后重放原命令。与[第一阶段 HTTP 契约](../specs/api.md)一致的公开用户只有字符串 id、name、email，按创建顺序。种子是 1、Lin、lin@example.org 和 2、Mei、mei@example.org。下一个编号 3。每个应用独立保存。

| 选择词与回看 | 输入与期望 |
| --- | --- |
| [P402](../courses/04/02.md) | GET /api/v1/health 可带查询，200 和 `{"status":"ok"}`，/missing 为 404。分别经 inject 和端口 |
| [P403](../courses/04/03.md) | GET /api/v1/users/1 直出 Lin。额外手验删模块导出的启动故障 |
| [P404](../courses/04/04.md) | GET /api/v1/users 的 page、pageSize 默认 1、20，每页最多 100，不收重复、前导零或不安全乘积。先算总数再切页，返回 items 与 pagination 的 page、pageSize、total、totalPages。POST 同路径创建 201，Location 指向详情。并发同邮箱只有一次成功，另一次 409 |
| [P405](../courses/04/05.md) | 姓名 trim 后 1～50，邮箱 trim 后小写，用下方规则。额外 id、admin、actor 和密码不得写入。非法字段一次列齐 `errors`，每项有 field、code 和非空 message，name 用 INVALID_NAME，email 用 INVALID_EMAIL |
| [P406](../courses/04/06.md) | GET 公开，POST 的 X-Demo-Role 仅本机 admin 通过。reader 得 403，缺失或其他值 401 加 WWW-Authenticate，拒绝不写。每次响应有新 X-Request-Id |
| [P407](../courses/04/07.md) | 编号符合正十进制安全整数，拒绝 01 等非规范写法。写入成功调用 write，传 `{ id, step: 'created', actor: 'admin-1' }`，id 是请求 ID，操作者从上下文取 |
| [P408](../courses/04/08.md) | 同一 write 收到 `{ id, step: 'end', ms }`，ms 非负有限。201 与 422 各一次，守卫的 403 零次。其他诊断只记安全字段 |
| [P409](../courses/04/09.md) | 对照下方问题表，核对头、正文、原因和副作用 |
| [P410](../courses/04/10.md) | 读回真实公开资源和文档，用独立 schema 校验 |

邮箱使用 [01.08](../courses/01/08.md) 的简化规则 `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`。只做本地语法练习。比如 `{"name":" Ada ","email":" ADA@example.org "}` 读回应为 Ada 和 ada@example.org。04.04 先显式取两个字段并清理，04.05 再把规则移到 Zod。P405 先交出结构化字段错误，04.09 再统一完整问题详情。

所有 JSON 错误使用 application/problem+json。status 等于实际状态，requestId 等于头，title 为安全短句，type 取 `https://example.org/problems/` 加小写并把下划线换成短横线的 code。400 区分 BAD_REQUEST（语法或路径）和 INVALID_PAGINATION。401 AUTH_REQUIRED，403 PERMISSION_DENIED。404 区分 USER_NOT_FOUND 和 RESOURCE_NOT_FOUND。409 USER_EMAIL_ALREADY_EXISTS。413 CONTENT_TOO_LARGE 限 16 KiB。415 UNSUPPORTED_MEDIA_TYPE 只收 application/json。422 VALIDATION_FAILED。500 INTERNAL_SERVER_ERROR 不含堆栈、路径和原文。错误方法按[原生分派](../courses/01/06.md)另做手验，已知路径的 405 应给 Allow。

## 文档与真实包 {#openapi}

GET /openapi.json 返回 OpenAPI 3.1 文档。练习用内联 JSON Schema，使单个响应可以独立送入 Ajv。paths 下声明 `/api/v1/users/{id}` 的 get 200、404，集合的 get 200 和 post 201、409、422，并补充其余错误、路径参数、查询与请求体。每个 responses 项有 description、headers 和 content。headers 写 X-Request-Id，201 再写 Location，401 写 WWW-Authenticate。成功用 application/json，问题用 application/problem+json。schema 要求必要字段，成功结构拒绝额外键，列表中的每一项也要限制字段。参照 `examples/nest/openapi.ts` 的小例。不能依赖网络上的文档服务。

`pnpm practice:nest` 运行十项。自动化不能代替个人造一条损坏记录复测 500、检查实例边界与代码组织。完成后去[第四阶段量表](../assessments/phase-04.md)。
