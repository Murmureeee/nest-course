# 环境准备

先准备 Node.js 和 pnpm，就能完成前两个阶段。到 [03.01](../nest/03/01.md) 再准备 Docker 和 PostgreSQL。

## 1. 确认本机工具

- **Node.js** 推荐 26，与课程 CI 一致。仓库声明的最低版本是 24.12.0。用 `node -v` 查看本机版本。
- **pnpm** 仓库指定 11.21.0。用 `pnpm -v` 核对版本。
- **编辑器与请求工具** 使用熟悉的编辑器即可。教材里的 PowerShell 示例用 `curl.exe` 发请求，也可以用你习惯的接口调试工具。

## 2. 获取课程仓库

```powershell
git clone https://github.com/Murmureeee/nest-course.git
cd nest-course
pnpm install --frozen-lockfile
```

## 3. 选择起点

**跟着课从零写**　打开 [01.01 创建工程](../nest/01/01.md)，在仓库外的空目录中搭建自己的 WorkHub。也可以使用仓库里的 `apps/workhub`。临时练习可放在已忽略的 `learning/` 目录。

**先看看完成效果**　在课程仓库根目录执行 `pnpm workhub:dev`。看到启动提示后，另开终端执行以下命令。

```powershell
curl.exe -i http://127.0.0.1:3000/health
```

收到 `200 OK` 并看到 `"service":"workhub"`，就连到了阶段 01 的参考服务。切回启动窗口按 Ctrl+C 停止，给自己的工程留出端口。连不上时先看[排错手册](./handbook.md#startup)。

## 4. 查阅与自检

| 仓库根目录命令 | 用途 |
| --- | --- |
| `pnpm dev` | 启动文档站，默认地址为 `http://127.0.0.1:5173` |
| `pnpm test` | 运行参考工程和实验的自动化测试 |
| `pnpm check` | 检查整个仓库，包括文档构建与站内链接 |

准备好就可以[进入第一课](../nest/01/01.md)。
