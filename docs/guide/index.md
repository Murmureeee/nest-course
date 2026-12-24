# 环境准备

## 选择练习方式 {#准备个人练习目录}

两种方式都能读课、运行示例、做练习和自评。**任选一种即可。**

- **只在本机练习**　[下载课程压缩包](https://github.com/Murmureeee/nest-course/archive/refs/heads/main.zip)，右键选「全部解压」。无需 GitHub 账号。记下解压后文件夹的位置，稍后在里面写代码。
- **使用个人学习仓库**　想管理代码版本、在多台电脑上练习，可以用自己的 GitHub 私有仓库。先检查下方的共用工具，再[创建或取回个人学习仓库](#repository)。这条路不用下载压缩包。

**本机已有个人学习仓库？** 可以[继续上次的练习](#workspace)，也可以先[获取官方新课](./study.md#获取官方新课)。

## 检查共用工具 {#tools}

第一次安装需要联网。两种方式都可以用 [VS Code](https://code.visualstudio.com/) 写代码。打开编辑器，点「终端 → 新建终端」。下文以 Windows 的 PowerShell 为例，输入一行命令后按回车，等它结束再输入下一行。

先在终端输入 `node -v`。Node.js 用来运行我们写的程序。看到 `v24.12.0` 或更高的 24 系列版本、或 26 LTS，就可以继续。找不到命令或版本太低，先[安装 Node.js LTS](https://nodejs.org/zh-cn/download)，完全退出并重开 VS Code，再试一次。

接着输入 `pnpm -v`。pnpm 负责安装课程用到的程序包。已经显示 `11.21.0` 就跳过下面两行。否则用随 Node.js 一起安装的 npm 安装指定版本，再查一次。

```powershell
npm install --global pnpm@11.21.0
pnpm -v
```

::: details PowerShell 提示禁止运行脚本
如果提示禁止运行 `npm.ps1` 或 `pnpm.ps1`，在同一窗口把命令开头改成 `npm.cmd` 或 `pnpm.cmd`，例如 `pnpm.cmd -v`。不用修改系统策略。代码块标注的 `powershell`、`js` 是语言名称，不用输入。
:::

只在本机练习的读者，现在就可以[打开解压后的课程目录](#workspace)。

## 个人学习仓库 {#repository}

这台电脑上已有 `nest-course-study`？直接[打开已有目录](#workspace)，不用重新初始化。

第一次创建，或换了电脑，先[检查 Node.js 和 pnpm](#tools)，再准备自己的 GitHub 账号、[Git](https://git-scm.com/downloads) 2.38+ 和 [GitHub CLI](https://cli.github.com/)。

::: details 第一次创建，或在新电脑上取回学习仓库
先在准备用来存放项目的文件夹打开终端。下面两行取得公共教材，进入 `nest-course`。如果已经有公共课程目录，直接在那个目录打开终端即可。

```powershell
git clone --single-branch --branch main https://github.com/Murmureeee/nest-course.git
Set-Location nest-course
```

用**自己的 GitHub 账号**登录。提示是否允许 Git 使用该账号时选 Yes。`workflow` 权限用于把课程自带的 GitHub Actions 工作流推到你的私有仓库。已经登录且有该权限时，只运行第二行核对账号。

```powershell
gh auth login --hostname github.com --git-protocol https --web --scopes workflow
gh auth status --hostname github.com
```

查看输出里当前使用的账号。如果登录失败或账号不对，先停在这里，重新登录并核对。

确认后再运行下面的命令。它会在该账号下创建私有仓库，首次把公共课程的 main 分支推到里面。已有符合要求的个人仓库时，命令会取回你自己的 main 分支。它不会上传原目录的练习、笔记或学习进度。

```powershell
pnpm student:init --cloud
```

看到「个人目录」后，切换到自己的学习仓库，核对远端地址。

```powershell
Set-Location ../nest-course-study
git remote -v
```

确认 `origin` 指向你的私有仓库，`upstream` 指向公共课程且推送地址为 `DISABLED`。如果命令报错，保留已有文件，先看[仓库检查与迁移](./study.md#选择个人私有仓库)。
:::

以后写练习、运行命令都在 **`nest-course-study`** 里进行。公共目录 `nest-course` 可以关掉。代码需要自己提交和推送，笔记与进度默认留在本机。换电脑时，按需[分别同步代码和进度](./study.md#换设备时分开处理进度和代码)。

## 打开练习目录 {#workspace}

在 VS Code 点「文件 → 打开文件夹」。本机方式选解压后的 `nest-course-main`，个人仓库方式选 `nest-course-study`。后文说的**根目录**就是能同时看到以下文件的那一层。

```text
├─ package.json           课程有哪些命令
├─ pnpm-workspace.yaml    哪些目录共用工具
├─ examples/              用来对照的示范
└─ learning/              自己写的实验文件
```

在这个目录重新打开终端。输入 `Get-Location`，应看到刚才选的目录。再输入 `Test-Path .\package.json`，应显示 `True`。若是 `False`，检查左侧是不是还要再打开一层文件夹。

## 安装课程依赖 {#install}

在根目录依次运行。第一行按课程锁定的版本下载工具，第一次需要联网。等提示符重新出现，再执行第二行检查安装结果。

```powershell
pnpm install --frozen-lockfile
pnpm student:doctor
```

最后一行应包含「**本机档案与任务模板可读 · 已安装依赖**」。如果仍提示安装，往上找第一条报错。找不到 `package.json` 就先核对目录。下载超时就检查网络，恢复后重跑第一行。其余问题见[排错手册](./handbook.md)。

## 写一个能运行的文件 {#file}

在左侧的 `learning` 文件夹上点右键，选择「新建文件」，输入 `hello.mjs`。已有同名练习时另取文件名，并同步改掉下方命令里的路径。`.mjs` 表示这是 JavaScript 文件，末尾不要多加 `.txt`。

在**编辑区**输入下面这一行，按 Ctrl+S 保存。它会把括号里引号包着的文字输出到终端。

```js [learning/hello.mjs]
console.log('我在这里')
```

点击下方的**终端**，输入下面这条命令，按回车。

```powershell
node learning/hello.mjs
```

看到「我在这里」后，把文件里的「这里」改成「家里」，保存。回到终端按 ↑ 调出上条命令，再按回车。现在应看到「我在家里」。两次结果不同，说明你改的文件和运行的文件是同一份。

::: details 结果没变，或者出现一串英文
先按 Ctrl+S 确认保存。用 `Test-Path .\learning\hello.mjs` 检查文件，结果应为 `True`。提示 `MODULE_NOT_FOUND` 时检查路径和后缀。提示 `SyntaxError` 时看文件名后的行号和下面的 `^`，核对引号和括号是否成对、是否用了英文半角。
:::

第一课会用两个终端。点终端右边的「+」再开一个，先开的叫 A，后开的叫 B。A 留给持续运行的服务，B 用来发请求。需要停止服务时，回到 A 按 Ctrl+C。

<div class="start-actions">

[开始第一课 →](../courses/01/01.md)

已经试过网页模拟？[接着做第一课的本机实验](../courses/01/01.md#local)。

</div>

<span id="bridge"></span><span id="interview"></span><span id="常用命令"></span><span id="记录进度"></span>

之后需要时再查[练习提示](./practice.md#bridge)、[常用命令](./practice.md#常用命令)和[记录进度](./practice.md#记录进度)。
