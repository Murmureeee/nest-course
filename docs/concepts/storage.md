---
prev: false
next: false
---

# 数据库与存储原理 · 有索引，为什么还要扫整张表？

**昨天你给 `status` 加了索引，查询走了索引。今天把同一条 SQL 发给 Bo，他却截回来一行 `Seq Scan`。**

先别让他重建索引。问一句「你那边十万张工单里，有多少张还是待领取的？」

## 先猜　十万张里找一百张，和找九万五千张

PostgreSQL 把表里的行放在一个个数据页上。给 `status` 建一棵 B-Tree 索引，就可以先按状态找到索引项，再根据它记录的位置找表里的行。

假设你要返回 `title`，索引里却只放了 `status`。如果几乎每一行都要取，先翻完一大堆索引项，再回表取标题，还划算吗？

启动 Docker，在[仓库根目录](../guide/index.md)执行。这里单独启用一个 PostgreSQL 18 临时库，占用本机 `55408`。它和 WorkHub 没有数据往来。

```powershell
docker compose -f labs/concepts/compose.yaml up -d --wait
node labs/concepts/storage.ts
```

两轮都有十万张工单，表结构、索引和下面这句查询完全相同。只改变待领取工单的比例。

```sql
SELECT title FROM tickets WHERE status = 'open'
```

| 待领取比例 | 本机一次扫描方式 | 估算行数 | 实际行数 | 本地缓冲块访问次数 |
| --- | --- | ---: | ---: | ---: |
| 0.1% | Index Scan | 107 | 100 | 102 |
| 95% | Seq Scan | 95,043 | 95,000 | 1,539 |

第二轮索引还在。规划器估计要拿到几乎整张表，干脆顺着表读一遍。第一轮只需要少数行，从索引出发更划算。两轮要返回的数据量本来就不同，不能拿最后一列算出「索引一定快多少倍」。

::: details 展开看数据分布如何改变。留意每次写入后都做了 ANALYZE

<<< @/../labs/concepts/storage.ts
:::

`ANALYZE` 帮规划器收集统计信息。`EXPLAIN ANALYZE` 还会真的执行语句，所以我们才能对上估算行数和实际行数。重新运行后，估算值可能变动。有的环境会选择位图扫描。先看实际命中数，再看选择的路径。临时表这里数的是本地缓冲区的块访问，不能直接当成物理磁盘读了几次。详见 [PostgreSQL 的查询计划说明](https://www.postgresql.org/docs/18/using-explain.html)。

## 再猜　找到了同一行，读到的状态就一样吗？

A 在事务里读了一次工单。B 用另一条连接把工单从 `open` 改成 `claimed` 并提交。A 没有结束事务，又读了一次。

```powershell
node labs/concepts/snapshots.ts
```

| A 的隔离级别 | A 第一次读 | B 提交后，A 再读 | A 结束事务再读 |
| --- | --- | --- | --- |
| READ COMMITTED | open | claimed | claimed |
| REPEATABLE READ | open | open | claimed |

这里的「快照」可以先理解成一条边界，决定了这次读取能看见哪些已经提交的变化。第一行，每条普通查询开始时都能拿到新的快照。第二行，A 的两次查询沿用第一次查询时的快照，直到这个事务结束。

::: details 对照两条真实连接。找到 B 修改和 A 提交这两个时间点

<<< @/../labs/concepts/snapshots.ts
:::

看见旧状态，不等于把工单锁住了。B 刚才确实改成了 `claimed`。真要防止两个人同时领取，回看 [03.09 的行锁](../nest/03/09.md)与[条件更新](../nest/03/10.md)。隔离级别的具体行为以 [PostgreSQL 事务隔离说明](https://www.postgresql.org/docs/18/transaction-iso.html)为准。

## 动手小练　写过日志，更新就算提交了吗？

数据库更新数据页时，会产生用于恢复的预写日志，简称 **WAL**。相关日志要先于被修改的数据页持久化。这样宕机后，就能根据日志重做需要的改动，不必在每次提交时立即写完所有数据页。

先猜下面两个结果能不能同时出现。更新产生了 WAL 记录，事务结束后，工单仍是 `open`。

```powershell
node labs/concepts/wal.ts
```

本机看到 `更新产生的 WAL 记录 1 回滚后 open`。注意这里的 `EXPLAIN ANALYZE` 真的执行了 `UPDATE`，然后脚本主动 `ROLLBACK`。日志里有过修改记录，不能单凭这一点判定业务已经提交。这个实验只观察更新与回滚，没有模拟磁盘损坏或宕机恢复。恢复过程可以继续读 [PostgreSQL 的 WAL 说明](https://www.postgresql.org/docs/18/wal-intro.html)。

::: details 看一眼写入、回滚和最后查询状态的顺序

<<< @/../labs/concepts/wal.ts
:::

想把这三件事记牢，关上页面用自己的话各回答一句。**怎么找到这一行？现在能看到哪一版？出故障后依据什么恢复？**

结束时在仓库根目录执行下面的命令。这个原理实验库放在临时文件系统里，停止后数据就消失。

```powershell
docker compose -f labs/concepts/compose.yaml down
```

---

[回到 03.02 查询计划](../nest/03/02.md) · [回到 03.08 两种分页](../nest/03/08.md) · [查看七个原理专题](./index.md)
