# HTTP 契约与错误码

采用已确认的 **A + B + B**。单条直接返回资源，分页使用 items 与 pagination，错误使用 [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html#section-3) 扩展。HTTP 状态与错误体 status 一致。前端通过状态、type 和稳定的 code 分支，文案可本地化。成功提示由调用端决定。

## 路径与数据

| 操作 | 约定 |
| --- | --- |
| GET /api/v1/users/:id | 200 单个公开资源，缺失返回 404 |
| POST /api/v1/users | 201 + Location + 新资源 |
| GET /api/v1/users?page=1&pageSize=20 | 200 分页，空页保留形状 |
| PATCH /api/v1/users/:id | 200 更新后的资源。PUT 表示完整替换可写字段 |
| DELETE /api/v1/users/:id | 204，无响应体。资源状态冲突可返回 409 |
| 异步工作 | 202 + 可查询的任务资源 |

版本放在 URL，资源名用复数。保留浅层嵌套。小型有界集合可直接返回数组。页码从 1 开始，第一阶段 pageSize 默认 20，上限 100。排序字段使用白名单，组合排序增加唯一键收尾。游标绑定过滤条件、租户和排序方向。下载和 SSE 保留各自的媒体类型。

```json
{ "items": [{ "id": "1", "name": "Lin" }], "pagination": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 } }
```

```json
{ "items": [], "pagination": { "nextCursor": null, "hasMore": false } }
```

## 失败协议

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

课程用 example.org 作示例命名空间，正式发布前改用自己控制的稳定 URI。type 与 code 保持一一映射，instance 可选。请求 ID 同步写入响应头和日志。默认不回显原始输入。前端要处理未知 code、超时和网关返回的非 JSON。

| 状态 | 代表错误码 | 客户端行动 |
| --- | --- | --- |
| 400 | BAD_REQUEST、INVALID_PAGINATION | 修正 JSON、路径或查询参数 |
| 401 | AUTH_REQUIRED、AUTH_ACCESS_TOKEN_EXPIRED | 携带 WWW-Authenticate，只有可刷新的过期凭证才合并刷新请求并至多重试一次 |
| 403 | PERMISSION_DENIED | 禁止该操作 |
| 404 | USER_NOT_FOUND、TICKET_NOT_FOUND、RESOURCE_NOT_FOUND | 同时用于隐藏跨租户私有资源 |
| 405 | METHOD_NOT_ALLOWED | 读取 Allow |
| 409 | USER_EMAIL_ALREADY_EXISTS、TICKET_ALREADY_CLAIMED、TENANT_MEMBER_LIMIT_EXCEEDED | 刷新状态，公开注册评估账号枚举风险 |
| 413 / 415 | CONTENT_TOO_LARGE、UNSUPPORTED_MEDIA_TYPE | 缩小请求体或修正 Content-Type |
| 422 | VALIDATION_FAILED | 使用 errors 绑定表单，field 路径与错误码独立于翻译 |
| 429 | RATE_LIMIT_EXCEEDED | 遵守 Retry-After |
| 500 / 503 | INTERNAL_SERVER_ERROR、SERVICE_UNAVAILABLE | 记录请求 ID，仅对安全可重试的请求退避 |

各领域维护 as const 错误定义，以 satisfies 校验结构，汇总时检查冲突。过滤器映射已知错误，数据库错误结合业务语境翻译，未知异常只暴露安全文案。StandardSchemaValidationPipe 使用 exceptionFactory 保留结构化 issues。OpenAPI 描述响应头、成功与错误类型，通过客户端契约测试防漂移。
