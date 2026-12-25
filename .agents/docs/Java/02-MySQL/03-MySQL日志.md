# MySQL 日志

## 1. 改一次余额，为什么需要三种日志？

假设转账前账户 A 有 1000 元，要转给 B 500 元。InnoDB 把包含余额的那一块数据读进内存，这块数据叫作页。先在内存页里把余额改成 500 元，磁盘上的数据页可以稍后再写。这样，同一页上的多次修改有机会合并成一次写入。

这就带来了三个不同的问题。

| 发生了什么 | 需要什么信息 | 谁来记录 |
| --- | --- | --- |
| A 已扣款，B 入账失败，需要撤销 | 怎样把余额还原为 1000 元 | InnoDB 的 [undo log](https://dev.mysql.com/doc/refman/8.4/en/innodb-undo-logs.html) |
| 转账已提交，数据页还没写回就断电 | 怎样在旧数据页上重做修改 | InnoDB 的 [redo log](https://dev.mysql.com/doc/refman/8.4/en/innodb-redo-log.html) |
| 另一台 MySQL 也要得到这笔转账 | 哪些数据发生了什么变化 | MySQL 服务层的 [binlog](https://dev.mysql.com/doc/refman/8.4/en/binary-log.html) |

撤销信息还有一个用途。别的事务查询余额时，如果不该看到这次扣款，就可以沿着历史记录还原出 1000 元。这也是 [MVCC](02-MySQL事务与MVCC.md) 能读到旧版本的原因。

## 2. 数据页还没写回，为什么能回复提交成功？

InnoDB 在把修改过的数据页写回磁盘前，先保证对应的重做日志已经落盘。这种先后顺序叫**预写日志（WAL）**。按默认的提交刷盘配置，提交时要保证相应的 redo 已持久化，无需等所有修改过的数据页都写完。

重启时，InnoDB 根据 redo 补上数据页缺少的修改，再利用 undo 回滚没有完成提交的普通事务。redo 里也可能有未提交事务的修改，所以只重做还不够。详见 [InnoDB 崩溃恢复](https://dev.mysql.com/doc/refman/8.4/en/innodb-recovery.html)。

## 3. redo 和 binlog 怎么避免一个成功、一个失败？

如果本机已经提交，binlog 却没留下这笔转账，副本就会少一笔。开启 binlog 时，MySQL 把 InnoDB 的提交拆成准备和最终提交两个阶段，中间写入 binlog。

1. **准备。** InnoDB 记录事务已经准备好，保留提交或回滚的可能。
2. **写 binlog。** MySQL 写入该事务的日志事件和提交标记。
3. **提交。** MySQL 通知 InnoDB 完成提交。

假设在第 2 步和第 3 步之间断电。恢复时，对处于准备状态的内部事务，MySQL 会核对 binlog 中有没有完整的事务提交记录。有就提交，没有就回滚。这就是**两阶段提交**。断电时日志能否保留下来还取决于刷盘设置，通常配合 `sync_binlog=1` 和 `innodb_flush_log_at_trx_commit=1`。
