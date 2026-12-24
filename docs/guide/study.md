# 可选同步与看板

[回到自学指南](./index.md)。默认一人一个本地目录。下载课程不会开通任何云服务。甲可以启用下面的私有功能，乙只在本机自学。两人的学习位置、代码和自评相互独立。

## 本机查看与备份

| 命令 | 会发生什么 |
| --- | --- |
| `pnpm student:doctor` | 检查 Node 版本、依赖安装提示、进度格式与任务模板，无需联网 |
| `pnpm student:init` | 初始化缺失的本地记录，保留已有档案。首次运行 `pnpm learn` 也能建档 |
| `pnpm student:status` | 查看已读、已验收和下一课，不打印证据 |
| `pnpm student:tasks` | 打印任务编号、依赖和本机文件路径 |
| `pnpm student:backup` | 将完整进度和证据写到 learning/backups，输出备份路径 |
| `pnpm student:restore "备份路径"` | 先验证文件、备份当前进度，再恢复并生成 current.md，输出恢复前的备份路径 |

恢复或同步前先关掉开发站，避免同时写档。备份含敏感证据，单独保管。若原进度文件损坏，先把它移到安全位置再恢复。以上备份只含进度 JSON。笔记、复盘、个人脚本和练习源代码需另外备份。更换设备也可用自己的安全介质复制整个学习目录，在新机重新安装依赖。

## 选择个人私有仓库

需要 Git 2.38+、GitHub CLI、个人 GitHub 账号和私有仓库读写权限。使用自己的账号，勿共用登录。此步骤会在该账号下创建或复用一个独立的私有仓库 `nest-course-study`。仓库说明用于识别课程来源，请保留。先从公共课程目录运行以下命令。

```powershell
gh auth login --hostname github.com --git-protocol https --web --scopes workflow
gh auth status --hostname github.com
pnpm student:init --cloud
cd ../nest-course-study
git remote -v
pnpm install --frozen-lockfile
pnpm student:status
```

已登录并有 `workflow` 权限可跳过登录。该权限用于推送课程自带的 GitHub Actions 工作流。如果 Git 还不能访问本人私有库，检查 Git 凭据或按需执行 `gh auth setup-git`。个人目录的 origin 指向自己的私有仓库，upstream 指向公共课程并禁用推送。新建时只复制公开 main 的历史。发现同名陌生仓库、非私有仓库或已有无关目录会停止，请先核对目标，不要删除原件。

**原本已有进度**　先在原目录运行 `pnpm student:backup`，再到新目录用该完整路径执行 restore。只在新目录没有个人修改时复制自己的练习、笔记和脚本。确认两处内容一致后，以个人目录为日常学习入口。公共仓库只用于取课。初始化不会自动上传旧目录，也不会把历史参考分支带入个人库。

## 换设备时分开处理进度和代码

**同步章节**　记录 02、03、04 的新课前先更新各设备的课程副本，旧版遇到未知章节会拒绝导入。在个人目录主动运行 `pnpm student:sync`。首次有记录时建立独立的 student-progress 分支。只同步章节号、read / practice / pass、等级和时间。不上传笔记、证据、成绩、原始日志、凭据或练习。另一台设备看得到通过状态，原始证据仍在原机。无记录时不会凭空产生一条进度。

不同章节合并，同章优先保留更深入的状态。一次单方重考可以改变等级。两台设备都改了同一章且等级不一致时，命令列出冲突，保留本机档案和两份备份。对照后执行 `pnpm student:sync --resolve=local` 或 `pnpm student:sync --resolve=remote`，一次选择本机或远端的全部冲突等级。各章需要不同选择时，先决定统一来源，再按实际证据逐章重记。远端有人抢先写入时重新同步，切勿强推。

**同步代码**　下列命令只在个人仓库运行。检查 origin、暂存文件和提交内容，确保没有笔记或凭据。只选择自己写的文件，手动推送前确认个人主分支为 main。

```powershell
git status --short --branch
git remote -v
git add -- exercises/phase-01/starter
git diff --cached
git commit -m "feat(practice): 完成工单详情"
git push origin main
```

**第二台电脑**　下载公共课程，在同一账号下重复 `student:init --cloud`。新建目录会取回私有 main。若目录已存在，先确认工作区干净，再在个人目录执行 `git pull --ff-only origin main`。安装依赖后运行 `pnpm student:sync` 和 `pnpm student:status`。两台机器都写了代码导致分支分叉时先保留两边提交，手动比较后再合并。离线或登录失败可以照常练习，稍后重试同步。

## 获取官方新课

在自己的 Git 学习副本中先保存修改、核对当前分支，再运行 `pnpm student:update`。命令从固定公共 main 取课并合并到当前分支，拒绝脏工作区、同一练习文件的双边修改和预检发现的冲突。遇到重叠先用 `git diff HEAD FETCH_HEAD -- exercises` 核对，两边代码由你整合。成功后安装锁定依赖并运行 `pnpm check`。更新不会自动推送。使用压缩包的同学可将新版解压到新目录，比较后再迁移自己的内容。

## 可选的私有 Issues 与 Projects

只想看任务用 `pnpm student:tasks`。想使用 GitHub 时，在个人目录选择下列命令，不需要先同步进度。

- `pnpm student:tasks --github` 创建或复用 M01～M04、七个课程标签、十六项任务和十三条阻塞关系。先确认个人远端 main 已包含新版任务，以便正文链接可打开。按 COURSE 编号识别，已有同名任务和关闭状态保留。
- `pnpm student:tasks --project` 包含上一步，并为开放任务配置私有看板。需要 Projects 写权限，使用经典授权时可先运行 `gh auth refresh -h github.com -s project`。只复用本人已关联当前私有库的同名看板。新看板有学习看板、本周计划、课程路线图与待验收任务四个视图。

先学 01.01～10，再做 006 和 007。两项都验收后再做 008，最后做 009。第二阶段的 011、012 可以分开做，012 通过后做 013，011 和 013 都完成再做 014。接着依次做 015、016（类型小结）、017～020（用户模块）、021、022（回到容器）。根据实际情况手动调整状态、用时和日期。读完一课、运行自检、移动卡片和记录掌握等级互相独立。看板的自动关闭规则可能随状态变更关闭 Issue，验收前请保留开放状态。

## 可选答疑

无需同步或看板也能请人答疑。只提供脱敏的最小复现，如「我预测会收到 404，实际是连接失败，已核对端口。请给我一个能区分原因的实验，先保留我的实现。」不想使用 AI 时按[故障手册](./handbook.md)、课内提示和[第一阶段量表](../assessments/phase-01.md)和[第二阶段量表](../assessments/phase-02.md)或[第三阶段](../assessments/phase-03.md)、[第四阶段](../assessments/phase-04.md)量表自查。
