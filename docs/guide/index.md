# 环境准备

只需要 3 分钟准备本机环境，无需注册任何额外服务或账号。

## 1. 需要安装的工具

- **Node.js**：推荐 **24 LTS 或 26+**（运行 `node -v` 确认）
- **pnpm**：推荐 **11.x**（没有的话执行 `npm install -g pnpm@11.21.0`）
- **编辑器**：VS Code 或你习惯的 IDE
- **接口调试工具**：终端自带的 `curl`（Windows 用 `curl.exe`），或者 Bruno / Postman / Insomnia / Apifox 任选一个

<span id="准备个人练习目录"></span><span id="file"></span>

## 2. 克隆仓库并安装依赖

```powershell
git clone https://github.com/Murmureeee/nest-course.git
cd nest-course
pnpm install --frozen-lockfile
```

## 3. 常用命令（记住这 4 条就够了）

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 本地启动课程文档站（默认 `http://127.0.0.1:5173`） |
| `pnpm workhub:dev` | 热重载启动阶段 01 的参考版 WorkHub（默认 `http://127.0.0.1:3000`） |
| `pnpm test` | 运行仓库里的自动化测试（含 WorkHub 阶段 01 的接口测试） |
| `pnpm check` | 一键执行类型检查、Lint、格式、测试、文档构建与死链检查 |

## 4. 你自己的代码写在哪里？

跟着课程从零搭建你自己的 WorkHub 时，两种方式任选一种：

1. **在仓库外部新建文件夹**（推荐，完全干净独立）：例如在 `D:\projects\my-workhub` 里按 [01.01](../nest/01/01.md) 一步步建起来，想上传就推到你自己的 GitHub 仓库。
2. **直接放在本仓库的 `apps/workhub`**：复用根目录已经装好的依赖，适合离线快速练习；临时实验脚本可以直接放进 `learning/`（已默认被 `.gitignore` 忽略）。

准备好就可以直接开始：[进入 01.01 认识 NestJS 与创建工程 →](../nest/01/01.md)
