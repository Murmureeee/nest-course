# 个人学习档案

`pnpm learn` 会在本目录创建 progress.json 和派生的 current.md，内容仅保存在本机。脚本只更新当前课程已开放的 42 课（01.01～01.12、02.01～02.11、03.01～03.08、04.01～04.10、03.09）。首次为空，不推断已掌握。

- `pnpm learn 01.01 read` 阅读。
- `pnpm learn 01.01 practice 0 "还无法解释端口占用"` 练习和卡点。
- `pnpm learn 01.01 pass 3 "独立复现 404 和拒绝连接，能解释区别"` 记录验收及依据。

第二阶段用 `pnpm learn 02.01 read` 等相同命令。旧记录无需重建。以 `pnpm learn 03.01 read` 为例，03.08 后先转到 04.01，04.10 后回到 03.09。05 只有大纲。42 课先推荐未读，再补未通过，最后复盘。日报实验的输入、速率、测量和复测结论可写到 reviews/phase-02.md。同步前先更新另一台设备的课程版本。

学习笔记放 notes/，复盘放 reviews/，反例放 mistakes/。勿记录密码与 Token。`pnpm student:status` 只看摘要。`pnpm student:backup` 备份进度及证据，关闭开发站后用 `pnpm student:restore "备份路径"` 恢复。笔记、代码和复盘另行保管。

每位学习者独用自己的目录。只有显式开启[个人私有仓库与同步](../docs/guide/study.md)才会同步章节号、状态、等级与时间。原始文件和证据留在本机。个人仓库与公共仓库均忽略本目录除 README 外的内容。
