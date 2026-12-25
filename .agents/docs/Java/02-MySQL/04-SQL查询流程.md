# SQL 查询流程

## 1. 一条 SELECT 从发出到返回经历了什么？

假设订单表 `orders` 有主键 `id`，还有按用户和下单时间排列的索引。用户 42 打开订单页，只想看最近的 10 笔订单。

```sql
SELECT id, create_time
FROM orders
WHERE user_id = 42
ORDER BY create_time DESC, id DESC
LIMIT 10;
```

我们只告诉 MySQL 要什么结果。究竟要读哪些行、是否需要额外排序，由 MySQL 决定。以 MySQL 8.4 和 InnoDB 为例。

1. **建立连接。** 建连时服务端验证身份。应用使用连接池时可以复用已建立的连接。
2. **理解语句。** 解析器检查语法，随后 MySQL 解析表名、列名并检查访问权限。列名写错了，在真正读订单之前就会报错。
3. **选择读法。** 可以扫描全表再筛选排序，也可以沿索引找到用户 42 的订单，按要求的顺序读取。优化器根据统计信息估算各方案的成本，选出的具体做法叫执行计划。
4. **读取并返回。** 执行器按照计划调用 InnoDB 取数据。若读出的顺序已满足要求，凑齐 10 条符合条件的记录就能停止。若还要排序，可能得先看完所有候选订单。

为什么加了 `LIMIT 10` 仍然很慢？它限制的是返回行数。数据库实际读了多少行，要看[执行计划](05-执行计划与SQL优化.md)。

## 2. 为什么 WHERE 不能直接筛选分组后的总数？

假设要找出至少有 3 笔已支付订单的用户，并按订单数取前 10 名。

```sql
SELECT user_id, COUNT(*) AS paid_count
FROM orders
WHERE status = 'PAID'
GROUP BY user_id
HAVING COUNT(*) >= 3
ORDER BY paid_count DESC, user_id
LIMIT 10;
```

按结果的逻辑形成过程，先用 `FROM` 确定数据来源。有多表关联时，先理解 `JOIN` 和 `ON` 如何匹配行。接下来分三步看。

1. `WHERE` 逐行排除未支付订单。这时还没有每个用户的订单总数。
2. `GROUP BY` 把同一用户的订单分成一组，`HAVING` 再筛掉不足 3 笔的组。
3. `SELECT` 确定输出列，有 `DISTINCT` 时对结果去重，再由 `ORDER BY` 排序、`LIMIT` 取前 10 行。

这个顺序用来理解 [SELECT 的语义](https://dev.mysql.com/doc/refman/8.4/en/select.html)。实际执行时，优化器可能提前过滤数据，或利用索引顺序省去排序。
