# 执行计划与 SQL 优化

## 1. 怎么判断一条查询慢在哪里？

假设订单页只返回 10 条数据却很慢。先从慢查询日志或应用监控找到具体语句，带上有代表性的用户 ID，看看 MySQL 打算怎么找这 10 条记录。

```sql
EXPLAIN FORMAT=TRADITIONAL
SELECT id, create_time
FROM orders
WHERE user_id = 42
ORDER BY create_time DESC, id DESC
LIMIT 10;
```

[EXPLAIN](https://dev.mysql.com/doc/refman/8.4/en/explain-output.html) 给出优化器选择的执行计划。假设单表查询显示 `type=ALL`、`key=NULL`、`rows=100000`、`filtered=1.00`，并出现 `Using filesort`。这些是假设值，可以这样读。

- **怎么找？** `type=ALL` 表示全表扫描。`possible_keys` 列出可能用于查找的索引，`key` 是实际选择的索引，这里没有选用。`type=index` 则通常表示扫描整棵索引，也可能读很多条。
- **预计读多少？** `rows` 是估算检查的行数，`filtered` 是预计通过剩余条件的百分比。这里预计检查 10 万行，约 1000 行通过筛选。别把它当成实测耗时或最终返回行数。
- **还要做什么？** `Extra` 里的 `Using filesort` 表示还要额外排序，排序可能在内存里完成。`Using index` 表示所需列可从索引取得，`Using index condition` 表示存储引擎先用索引中的列过滤，再决定是否取完整记录。

## 2. 怎样让数据库少读一些订单？

假设表里只有主键索引。按订单 ID 排列时，用户 42 的订单可能散布各处。可以先把同一用户的订单排在一起，再按时间排列，时间相同用 ID 确定先后。

```sql
CREATE INDEX idx_user_time_id ON orders(user_id, create_time, id);
```

这样 MySQL 有机会先定位用户 42，再从这段索引的末尾向前读。查询需要的列都在索引里，取够 10 条即可停止。这也解释了为什么[联合索引](https://dev.mysql.com/doc/refman/8.4/en/multiple-column-indexes.html)的列顺序要结合筛选条件和[排序方向](https://dev.mysql.com/doc/refman/8.4/en/order-by-optimization.html)来定。

如果只查某一天，直接写 `create_time >= '2026-01-01' AND create_time < '2026-01-02'`，普通时间索引就有清楚的起止边界。对列套上 `DATE(create_time)` 再比较，通常难以直接用原索引定位这一段。

## 3. 建完索引怎么确认有效？

先对比修改前后的计划，看是否选中目标索引、是否仍要排序。再在可控环境对同一条查询用 [EXPLAIN ANALYZE](https://dev.mysql.com/doc/refman/8.4/en/explain.html) 查看实际执行情况。它会真的执行查询，要先评估开销。

从读取订单的那一步看实际返回行数、耗时和循环次数。某一步平均每次输出 10 行，执行了 100 次，总输出约 1000 行。只看最上层的 `LIMIT` 就会漏掉下面的工作量。

最后用订单量不同的用户复测响应时间，同时评估写入成本。每新增一棵索引，插入订单时都要维护它。若已有索引能满足查询，先验证能否复用。
