## BullMQ

`POST /jobs` 不带请求体，取出任务编号。稍后用 `GET /jobs/<id>` 观察 `state` 变为 `completed`。示例只保留最近一批结果。
