# 环境准备

跟着 WorkHub 学，先准备 Git、Node.js 和 pnpm 就能完成前两个阶段。到 [03.01](../nest/03/01.md) 再准备 Docker 和 PostgreSQL。

只想写脚手架？直接看 [CLI 01 的准备步骤](../nest/06/01.md)，在空目录里开课，可以跳过下面的仓库安装。

## 1. 确认本机工具

- **Git** 用 `git --version` 检查，下面用它下载课程仓库。
- **Node.js** 推荐 26，与课程 CI 一致。仓库声明的最低版本是 24.12.0。用 `node -v` 查看本机版本。
- **pnpm** 仓库指定 11.21.0。用 `pnpm -v` 核对版本。
- **编辑器与请求工具** 使用熟悉的编辑器即可。发请求时，选命令行或你常用的 Bruno、Apifox、Postman 其中一种就行。课程会在当前浏览器记住你的选择。

## 2. 获取课程仓库

在准备存放项目的文件夹里打开 PowerShell。`Get-Location` 可以查看当前目录。如果已经下载过仓库，直接在 `nest-course` 根目录执行最后一行。

```powershell
git clone https://github.com/Murmureeee/nest-course.git
cd nest-course
pnpm install --frozen-lockfile
```

## 3. 选择起点

**跟着课从零写**　打开 [01.01 创建工程](../nest/01/01.md)，在仓库外的空目录中搭建自己的 WorkHub。临时练习也可以按第一课的方式 B 在仓库里创建 `learning/workhub`。

```text
你的学习文件夹/
  nest-course/    # 课程仓库，pnpm workhub:dev 启动参考版
  workhub/        # 第一课方式 A 创建的工程，pnpm run start:dev 启动自己的服务
```

**先看看完成效果**　在课程仓库根目录执行 `pnpm workhub:dev`。看到启动提示后，选一种方式向服务发个请求。

<RequestTabs>

另开一个 PowerShell 窗口执行。

```powershell
curl.exe -i http://127.0.0.1:3000/health
```

<template #gui>

**GET** `http://127.0.0.1:3000/health`

新建一个 HTTP 请求，选好方法，粘贴网址，直接发送。这个请求不用填 Body。

</template>
</RequestTabs>

收到 `200 OK` 并看到 `"service":"workhub"`，就连到了阶段 01 的参考服务。切回启动窗口按 Ctrl+C 停止，给自己的工程留出端口。连不上时先看[排错手册](./handbook.md#startup)。

## 4. 查阅与自检

| 仓库根目录命令 | 用途 |
| --- | --- |
| `pnpm dev` | 启动文档站，默认地址为 `http://127.0.0.1:5173` |
| `pnpm test` | 运行参考工程和实验的自动化测试 |
| `pnpm check` | 检查整个仓库，包括文档构建与站内链接 |

准备好就可以[进入第一课](../nest/01/01.md)。
