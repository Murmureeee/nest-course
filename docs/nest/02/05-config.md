# 02.05（续）@nestjs/config 与 .env

**上一课为了让 `GET /health` 里的服务名变成 `demo`，我们特意跑到 `src/app.ts` 里改了一行代码。要是同事也想在自己电脑上换个名字，难道每个人都得改一遍源码？**

还记得 [02.04](./04.md) 里我们说过，磁盘上的 `.env` 文件和进程里的环境变量是两件事吗？今天就把服务名和端口写进文件里，用 [Nest 官方的 `@nestjs/config`](https://docs.nestjs.com/application/configuration) 来读。

先别急着删掉 `src/config` 目录。打开里面的三个文件，看看哪些代码还用得上。

| 文件 | 今天怎么改 |
| --- | --- |
| `config.schema.ts` | 原样保留，继续用 Zod 校验端口、补默认值 |
| `config.module.ts` | 去掉 `APP_CONFIG` 的注册，导入官方的 `ConfigModule` |
| `config.service.ts` | 改成注入官方的 `ConfigService`，保留原来的 `get()` 用法 |

## 第一步　把服务名和端口写进文件 {#resume}

继续用 [02.05](./05.md) 结束时的 `workhub`，确认 `src/app.ts` 里已经恢复了 `AppModule.register(options)`。按 `Ctrl+C` 停掉开发服务，在 `package.json` 所在目录安装依赖。

```powershell
pnpm add -E @nestjs/config@12.1.2
```

::: details 已经学到后面几课，怎么补上这次改动？
装好依赖后，保留自己的 `config.schema.ts`、启动脚本和环境文件。只要把 `src/config` 里的另外两个文件改成下面的最终写法，就可以回到原来的进度。后面的端口和收件箱实验用的是第二章的内存版工程。

**`src/config/config.module.ts`**

<<< @/../examples/workhub-02/src/config/config.module.ts

**`src/config/config.service.ts`**

<<< @/../examples/workhub-02/src/config/config.service.ts

已经写过 [04.04 的令牌测试](../04/04.md#第四步-不用等-15-分钟——用虚拟时钟测试令牌过期) 的同学，在 `tests/token.test.ts` 里加上 `import { ConfigService } from '@nestjs/config'`，把 `new AppConfigService(config)` 改成 `new AppConfigService(new ConfigService(config))`，再运行 `pnpm exec vitest run tests/token.test.ts`。
:::

在同一目录下新建 `.env.demo`，一行写一项配置。

```dotenv
APP_NAME=demo
PORT=3301
```

特意换个端口，免得只看见一个 `200`，还以为新配置生效了。这里用单独的练习文件，已有的 `.env` 和个人配置都留着。

**现在直接运行 `pnpm run start:dev`，应用会监听 `3301` 吗？**

试一下。按前几课的默认环境，终端依然打印 `workhub (development) 已启动：http://127.0.0.1:3000`。打开 `src/app.module.ts` 就知道原因了。

```ts
AppConfigModule.forRoot(options.env ?? process.env)
```

我们没传 `options.env`，于是读的是 `process.env`。可从创建文件到启动应用，咱们还没写过一行代码去读 `.env.demo` 呢！按 `Ctrl+C` 停下来，接着改。

## 第二步　用 `ConfigModule` 读文件，继续用 Zod 校验

打开 `src/config/config.module.ts`，先看今天要用到的这几行。

```ts
ConfigModule.forRoot({
  envFilePath: '.env.demo',
  validate: parseAppConfig,
})
```

`forRoot` 是不是特别眼熟？上一课我们自己写了一个动态模块，今天换成调用别人写好的动态模块。

- **`envFilePath`** 告诉它去哪儿读文件。不填时默认找 `.env`，今天文件名多了个 `.demo`，所以要写出来。
- **`validate: parseAppConfig`** 留意函数名后面没有圆括号。等 `ConfigModule` 读完文件，合并进程里的环境变量，再调用我们写好的函数。端口转成数字、没填的字段补默认值、填错就报错，这些规则一行都不用重写。

> 如果你在启动前就给终端设过 `PORT` 或 `APP_NAME`，默认会优先用进程里已有的值。遇到端口对不上，先在启动服务的终端里看看 `$env:PORT` 和 `$env:APP_NAME`。

把 `config.module.ts` 改成下面这样。保留我们自己的 `AppConfigModule` 和 `@Global()`，把原来注册 `APP_CONFIG` 的那段 `useFactory` 换成 `imports` 里的官方模块。其他模块依然可以直接注入我们导出的 `AppConfigService`。

```ts
// src/config/config.module.ts
import { type DynamicModule, Global, Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'

import { parseAppConfig } from './config.schema.js'
import { AppConfigService } from './config.service.js'

@Global()
@Module({})
export class AppConfigModule {
  static forRoot(env: Record<string, string | undefined> = process.env): DynamicModule {
    return {
      module: AppConfigModule,
      imports: [
        ConfigModule.forRoot({
          envFilePath: '.env.demo',
          validate: parseAppConfig,
        }),
      ],
      providers: [AppConfigService],
      exports: [AppConfigService],
    }
  }
}
```

如果编辑器把形参 `env` 标灰了，或者提示 `env` 没被使用，**先别删它**。待会儿我们用上一课的测试配置试一下。

## 第三步　把 `ConfigService` 注入进来

接着打开 `src/config/config.service.ts`。既然官方模块已经提供了 `ConfigService`，我们就可以把原来的 `Symbol('APP_CONFIG')` 和 `@Inject(APP_CONFIG)` 一起去掉了。

```ts
// src/config/config.service.ts
import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import type { AppConfig } from './config.schema.js'

@Injectable()
export class AppConfigService {
  constructor(private readonly config: ConfigService<AppConfig, true>) {}

  get<K extends keyof AppConfig>(key: K): AppConfig[K] {
    return this.config.get(key, { infer: true })
  }
}
```

**为什么还留着自己的 `AppConfigService`？** 回想一下 02.04，当时我们费了点劲，才让编辑器知道 `get('PORT')` 返回数字、`get('APP_NAME')` 返回字符串。现在把类型推导的写法集中在这一个文件里，`main.ts`、健康检查和通知器三处就都不用跟着改了。

- **`ConfigService<AppConfig, true>`** 里的 `AppConfig` 告诉 TypeScript 有哪些配置项，`true` 表示我们已经做过校验。这样读 `PORT` 时，类型里就不会额外多出一个 `undefined`。真正检查端口的还是 Zod。
- **`{ infer: true }`** 让 `get` 根据传入的键名推导返回类型。传入 `'PORT'` 就得到 `number`，拼成 `'PROT'` 依然会标红。

::: details 为什么有的项目直接在 AppModule 里写 ConfigModule.forRoot()？
如果整个应用只需要一份环境配置，可以直接在根模块的 `imports` 里这样写。

```ts
ConfigModule.forRoot({ isGlobal: true, validate: parseAppConfig })
```

`isGlobal: true` 跟上一课的 `@Global()` 起到同样的作用，其他模块可以直接注入官方的 `ConfigService`。WorkHub 里加了 `@Global()` 的是我们自己的 `AppConfigModule`，对外导出的是 `AppConfigService`。看看 `TicketsModule` 里的 `inject`，你就知道通知器用的是哪一个了。
:::

## 验证　文件里的 `3301` 读出来是什么类型？

在 `src/main.ts` 的 `await app.listen(port, host)` **上方**临时加一行。

```ts
console.log('端口', port, typeof port)
```

重新运行 `pnpm run start:dev`，看启动日志。

```text
端口 3301 number
demo (development) 已启动：http://127.0.0.1:3301
```

文件里明明没有写 `NODE_ENV`，`development` 又是从哪儿来的？回头看一眼 `AppConfigSchema` 里的 `.default('development')`。连同刚才的 `number`，这两处都能看出 `parseAppConfig` 已经执行过了。

换到另一个终端，请求一次健康检查，再创建一张工单。**注意这次地址里的端口。**

<RequestTabs>

```powershell
$OutputEncoding = [System.Text.UTF8Encoding]::new($false)
curl.exe -sS -i 'http://127.0.0.1:3301/health'
'{"title":"茶水间饮水机漏水"}' | curl.exe -sS -i -X POST 'http://127.0.0.1:3301/api/tickets' -H 'Content-Type: application/json' --data-binary '@-'
```

<template #gui>

**1. GET** `http://127.0.0.1:3301/health`

**2. POST** `http://127.0.0.1:3301/api/tickets`

请求体选 **JSON**，填入 `{"title":"茶水间饮水机漏水"}`。

</template>
</RequestTabs>

第一条返回 `{"status":"ok","service":"demo","env":"development"}`，第二条返回 `201`，终端照常打印 `[WorkHub Notify] created ticket #3 by anonymous`。

看起来一切正常。可上一课我们还特意留了一个入口，你还记得是给谁用的吗？

## 踩坑体验　明明传了 `test`，为什么还是开发环境？

在 `src/main.ts` 里，把 `const app = await createApp()` 临时改成下面这一行，模拟以后跑测试时自己传入配置。

```ts
const app = await createApp({ env: { NODE_ENV: 'test', PORT: '3302' } })
```

**先预测一下。** 文件里写的是 `3301`，代码里传的是 `3302`。保存后程序会监听哪个端口？再创建一张工单，通知会进收件箱吗？

等热重载完成，看一眼终端。

```text
端口 3301 number
demo (development) 已启动：http://127.0.0.1:3301
```

怎么连 `test` 也丢了？再往 `3301` 发一次刚才的创建请求，终端依然打印 `[WorkHub Notify]`。带着这个现象，顺着 `env` 往下找。

1. `createApp({ env: ... })` 把参数传给了 `AppModule.register(options)`。
2. `options.env ?? process.env` 取到了我们传的对象，又把它交给了 `AppConfigModule.forRoot(env)`。
3. 再往下呢？**刚才传进来的 `env`，在方法体里一次都没用到！**

原来 `validate` 收到的是官方模块从文件和进程里读到的值。我们传给 `createApp` 的那份对象，压根没传给 `parseAppConfig`。

还记得上一课的 `useFactory: () => parseAppConfig(env)` 吗？这次把同一个工厂函数交给 `ConfigModule` 的 **`load`**，就能让它用上这份 `env` 了。

回到 `src/config/config.module.ts`，只替换 `imports` 里面的 `ConfigModule.forRoot(...)`，删掉刚才的 `envFilePath` 和 `validate`。

```ts
        ConfigModule.forRoot({
          ignoreEnvFile: true,
          skipProcessEnv: true,
          load: [() => parseAppConfig(env)],
        }),
```

这三行倒过来看更容易懂。

- **`load`** 接收一个工厂函数数组。Nest 创建配置时会调用里面的函数，把返回的对象交给 `ConfigService`。我们已经在函数里调了一次 `parseAppConfig(env)`，校验和类型转换都还在。
- **`skipProcessEnv: true`** 让 `ConfigService.get()` 查不到某一项时，到这里就停下，不再去 `process.env` 里翻找同名值。
- **`ignoreEnvFile: true`** 让官方模块跳过自动读取 `.env` 的步骤。启动时到底读哪份文件，待会儿由我们自己指定。

::: details 核对最终的 `src/config/config.module.ts`
<<< @/../examples/workhub-02/src/config/config.module.ts
:::

**先别把 `main.ts` 改回去。** 这次传了 `NODE_ENV` 和 `PORT`，唯独没传 `APP_NAME`。再猜一次，`service` 会是文件里的 `demo`，还是 02.04 里写的默认值 `workhub`？

在 `src/tickets/ticket-notifier.ts` 的 `InMemoryTicketNotifier.notify()` 里，紧跟着 `this.events.push(event)` 临时加一行，方便确认通知真的进了数组。

```ts
    console.log('收件箱', this.events.length, event.type)
```

等热重载完成，换到 **`3302`** 再发一遍刚才的两条请求。

<RequestTabs>

```powershell
$OutputEncoding = [System.Text.UTF8Encoding]::new($false)
curl.exe -sS -i 'http://127.0.0.1:3302/health'
'{"title":"茶水间饮水机漏水"}' | curl.exe -sS -i -X POST 'http://127.0.0.1:3302/api/tickets' -H 'Content-Type: application/json' --data-binary '@-'
```

<template #gui>

**1. GET** `http://127.0.0.1:3302/health`

**2. POST** `http://127.0.0.1:3302/api/tickets`

请求体选 **JSON**，填入 `{"title":"茶水间饮水机漏水"}`。

</template>
</RequestTabs>

`GET /health` 返回 `{"status":"ok","service":"workhub","env":"test"}`，创建成功后终端打印 `收件箱 1 created`。

再看一眼 `options.env ?? process.env`。**`??` 选的是整个对象。** 只要传了 `env`，就用这一份，缺的字段由 Zod 补默认值。这样以后你和同事本机的服务名哪怕完全不同，同一条测试也能得到相同的结果。

还想确认换成 `load` 后校验有没有生效？把 `main.ts` 里传入的 `PORT: '3302'` 临时改成 `PORT: 'abc'`。看到熟悉的 `环境变量配置无效：PORT` 后，改回 `'3302'`，等服务重启，再请求一次 `GET /health` 确认恢复。

## 动手小练　同一份文件，为什么一会儿生效，一会儿不生效？

先保留 `main.ts` 里手动传进去的 `env`。按 `Ctrl+C` 停掉开发服务，这次给启动命令加个 `--env-file`，让 Node.js 在运行 `main.ts` 之前就把文件读进 `process.env`。

```powershell
pnpm run start:dev --env-file .env.demo
```

这回 `process.env` 里明明有 `APP_NAME=demo` 了。**再请求一次 `GET /health`，能看到 `demo` 吗？**

先看启动端口，发一次请求。然后保持这条启动命令运行，只把 `main.ts` 里创建应用的那一行恢复成 `const app = await createApp()`。等热重载完成，再看一眼端口，重新请求一次。两次分别用到了哪份配置？

::: details 做完再核对
| 看哪一项 | 传入 `env` | 省略 `env` |
| --- | --- | --- |
| 监听端口 | `3302` | `3301` |
| `service` | `workhub` | `demo` |
| `env` | `test` | `development` |

第一次，传入的对象里没有 `APP_NAME`，Zod 补上了 `workhub`。第二次，没传 `env`，这才轮到 `process.env` 里的 `demo` 和 `3301` 出场。

那 `ignoreEnvFile: true` 怎么还读到了文件里的值？它只让 `ConfigModule` 跳过读文件这一步。等 `ConfigModule` 开始工作时，启动命令已经替它读完了。[03.03](../03/03.md) 里我们就用这个办法把数据库地址交给 WorkHub。
:::

**恢复现场。** 确认 `main.ts` 里已经改回 `createApp()`，删掉打印端口类型和收件箱条数的两句临时日志。`src/config` 里的改动全部保留。按 `Ctrl+C` 停掉服务，重新执行 `pnpm run start:dev`，确认回到 `workhub (development) 已启动：http://127.0.0.1:3000`。

到这里，应用怎么启动、依赖怎么组装，我们就都亲手走了一遍。[下一课](./06.md)把镜头转向一条真正的 HTTP 请求。发一个空对象 `{}` 过来，为什么有时候连控制器的第一行代码都还没执行，客户端就收到了 `400`？
