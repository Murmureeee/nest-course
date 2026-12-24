# HTTP 契约与错误码

## 问题与目标

前端需要分辨空列表、资源不存在、字段错误、状态冲突和系统故障。若只能分析提示文案，翻译或网关变化都会破坏客户端逻辑。后端需要把同一次失败对应到安全的诊断记录。

## 解决方案

采用已确认的 **A + B + B**。单条直接返回资源，分页使用 items 与 pagination，错误使用 [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html#section-3) 扩展。HTTP 状态与错误体 status 一致。前端通过状态、type 和稳定的 code 分支，文案可本地化。成功提示由调用端决定。

## 用户故事

1. **A01** 作为调用者，我希望直接读取单个公开资源，以便在详情页消费稳定的字段。
2. **A02** 作为列表使用者，我希望过滤后再按稳定顺序分页，以便区分空页、空结果和非法输入。
3. **A03** 作为提交者，我希望通过 Location 读回刚创建的资源，以便确认服务已保存正确的数据。
4. **A04** 作为表单开发者，我希望分辨 JSON、媒体类型、大小和字段错误，以便准确标记需要用户修正的输入。
5. **A05** 作为业务调用者，我希望通过稳定的冲突码识别重复提交或并发抢占，以便刷新状态并避免重复写入。
6. **A06** 作为支持人员，我希望凭请求 ID 定位错误，以便无需索取密码、令牌或原始表单。
7. **A07** 作为企业成员，我希望无权访问时不会泄露其他租户的资源是否存在，以便保护数据边界。
8. **A08** 作为客户端维护者，我希望能处理未知错误码、过期凭据、限流和网络中断，以便控制重试次数与副作用。
9. **A09** 作为接口维护者，我希望对照 OpenAPI、实际响应和错误目录，以便发现破坏客户端的变更。

## 实施决策

### 路径与数据

阶段 01 的用户目录实现健康检查、读取、页码分页和创建。工单收件箱由学习者独立实现。下表同时列出后续模块遵循的通用约定，PATCH、PUT、DELETE、异步任务和游标分页均待对应业务引入。

| 操作 | 约定 |
| --- | --- |
| GET /api/v1/users/:id | 200 单个公开资源，缺失返回 404 |
| POST /api/v1/users | 201 + Location + 新资源 |
| GET /api/v1/users?page=1&pageSize=20 | 200 分页，空页保留形状 |
| PATCH /api/v1/users/:id | 200 更新后的资源。PUT 表示完整替换可写字段 |
| DELETE /api/v1/users/:id | 204，无响应体。资源状态冲突可返回 409 |
| 异步工作 | 202 + 可查询的任务资源 |

版本放在 URL，资源名用复数。保留浅层嵌套。小型有界集合可直接返回数组。页码从 1 开始，第一阶段 pageSize 默认 20，上限 100。排序字段使用白名单，组合排序增加唯一键收尾。游标绑定过滤条件、租户和排序方向。下载和 SSE 保留各自的媒体类型。

### 失败协议

对 JSON 错误统一使用 `application/problem+json`。课程要求 `type`、`title`、`status`、`code` 和 `requestId`，可按需提供安全的 `detail` 与 `instance`。字段校验失败用 `errors` 给出字段路径、字段码和展示文案。上述必填约束属于本项目的约定。

课程用 example.org 作示例命名空间，正式发布前改用自己控制的稳定 URI。type 与 code 保持一一映射。请求 ID 放在 X-Request-Id 响应头，WorkHub 再将它写入关联日志。默认不回显原始输入。

| 状态 | 代表错误码 | 客户端行动 |
| --- | --- | --- |
| 400 | BAD_REQUEST、INVALID_PAGINATION | 修正 JSON、路径或查询参数 |
| 401 | AUTH_REQUIRED、AUTH_ACCESS_TOKEN_EXPIRED | 服务端返回 WWW-Authenticate。客户端仅对可刷新的过期凭证合并刷新请求，至多重试一次 |
| 403 | PERMISSION_DENIED | 禁止该操作 |
| 404 | USER_NOT_FOUND、TICKET_NOT_FOUND、RESOURCE_NOT_FOUND | 同时用于隐藏跨租户私有资源 |
| 405 | METHOD_NOT_ALLOWED | 读取 Allow |
| 409 | USER_EMAIL_ALREADY_EXISTS、TICKET_TITLE_EXISTS、TICKET_ALREADY_CLAIMED、TENANT_MEMBER_LIMIT_EXCEEDED | 刷新状态，公开注册评估账号枚举风险 |
| 413 / 415 | CONTENT_TOO_LARGE、UNSUPPORTED_MEDIA_TYPE | 缩小请求体或修正 Content-Type |
| 422 | VALIDATION_FAILED | 使用 errors 绑定表单，field 路径与错误码独立于翻译 |
| 429 | RATE_LIMIT_EXCEEDED | 遵守 Retry-After |
| 500 / 503 | INTERNAL_SERVER_ERROR、SERVICE_UNAVAILABLE | 记录请求 ID，仅对安全可重试的请求退避 |

WorkHub 各领域维护 `as const` 错误定义，以 `satisfies` 校验结构，汇总时检查冲突。过滤器映射已知错误，数据库错误结合业务语境翻译，未知异常只暴露安全文案。StandardSchemaValidationPipe 使用 exceptionFactory 保留结构化 issues。OpenAPI 描述响应头、成功与错误类型，通过客户端契约测试防漂移。

`TICKET_TITLE_EXISTS` 用于入门练习的同名冲突。WorkHub 的工单领取冲突使用 `TICKET_ALREADY_CLAIMED`。练习中的标题唯一规则不自动延伸到 WorkHub。遇到连接失败、非 JSON 网关响应或未知错误码时，客户端保留可用的状态和追踪信息，显示安全提示，避免无条件重放写请求。

### 阶段 02 的下载

本机教学示例以 GET /api/v1/users/export 返回合成 CSV。独立练习下载固定日报，见[输入输出约定](../guide/node.md)。成功用 text/csv。能正常发出错误体时沿用问题详情。在传输途中失败时关闭损坏的连接，不能将 JSON 接到 CSV 后面。扩展练习在并发名额用尽时使用 503、SERVICE_UNAVAILABLE 和 Retry-After。

## 验收决策

| 边界 | 可重放场景 | 需要观察的结果 |
| --- | --- | --- |
| 现有用户目录 | 读取、缺失、非法页码、坏 JSON、字段错误、创建、重复、读回 | HTTP 实验顺序为 200、404、400、400、422、201、409、200。另用契约测试核对头、媒体类型、正文和实例隔离 |
| 现有用户目录 | 非 JSON 媒体、超过 16 KiB、非法字段、并发同邮箱 | 分别得到 415、413、422 和一组 201 / 409。响应无敏感输入，额外管理字段不会写入返回资源 |
| 独立工单练习 | 详情与缺失、状态与空页、创建与失败 | 通过三组公开 HTTP 测试。404 的请求 ID 与头一致。坏请求后列表总量不变，成功可读回 |
| 后续 WorkHub | 复用真实端口测试，对照 OpenAPI 和浏览器操作 | 成功字段白名单生效，401 与 403 可区分，跨租户私有资源与缺失响应语义一致，未知异常和序列化失败不暴露内部信息 |
| 后续错误目录 | 新增或修改领域错误，再重放旧客户端场景 | 唯一性、type 与 code 映射、状态和字段路径可验证。翻译改变不影响客户端分支 |

## 范围外

不以固定 200 表示全部结果，不额外包装单资源，不把数据库异常、堆栈或原始凭据交给用户。下载、SSE 和 204 按各自协议处理。两期 HTTP 练习入口的初始 501 只表示尚未实现。

## 补充说明

保留原契约示例供前后端对照。两个列表分别展示页码与游标，调用者按接口选择对应形状。最后一个例子展示可绑定嵌套表单的字段问题。

```json
{ "items": [{ "id": "1", "name": "Lin" }], "pagination": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 } }
```

```json
{ "items": [], "pagination": { "nextCursor": null, "hasMore": false } }
```

```http
HTTP/1.1 422 Unprocessable Content
Content-Type: application/problem+json
X-Request-Id: req_demo

{
  "type": "https://example.org/problems/validation-failed",
  "title": "提交的字段有误",
  "status": 422,
  "code": "VALIDATION_FAILED",
  "detail": "请检查表单。",
  "requestId": "req_demo",
  "errors": [{"field": "members.0.email", "code": "INVALID_EMAIL", "message": "邮箱格式不正确"}]
}
```
