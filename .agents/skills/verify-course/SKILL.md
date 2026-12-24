---
name: verify-course
description: 验证 nest-course 的代码编译、Lint/格式、自动化测试、VitePress 构建与站内无死链。
---

# 课程与参考工程验证

改动课程文档、VitePress 配置或参考工程后，运行以下检查（全部通过才能报告完成）：

1. 类型检查：`pnpm typecheck`（覆盖根目录、`examples/workhub-01`、`examples/meta`、`examples/standard` 与 `docs`）
2. 代码规范：`pnpm lint` 与 `pnpm format:check`
3. 自动化测试：`pnpm test`（含 WorkHub 参考工程接口测试与保留基础测试）
4. 文档构建与死链检查：`pnpm build` 后执行 `pnpm check:links`

以上全部集成在一条命令里：`pnpm check`。
