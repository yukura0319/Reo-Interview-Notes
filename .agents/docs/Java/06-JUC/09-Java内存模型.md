# Java内存模型

## Java内存模型

### 1. JMM 如何保证一个线程看见另一个线程的写入？

Java 内存模型用 happens-before 约束跨线程读写的可见性与顺序。它描述允许观察到的结果。

假设 data 初始为 0，ready 是初始为 false 的 volatile 字段。唯一的写线程先写 `data = 42`，再写 `ready = true`。读线程先检查 ready，读到 true 后才读 data，并且没有其他写入。

### 2. 为什么 data 不是 volatile 也能看到 42？

写 data 在写 ready 之前。对 ready 的 volatile 写先行发生于随后对它的读。读 ready 又在读 data 之前。利用传递性，最初写入的 42 对最后的读取可见。如果先发布 ready 再写 data，这条保证就断了。

同一把锁的释放和后续获取、start 与新线程动作、线程结束与成功 join 也能建立这样的关系。volatile 计数器的自增仍是读、改、写多步。

![写 data = 42，写 ready 为真，读到 ready 为真，读到 data = 42](images/09-juc.svg)

参考 [先行发生规则](https://docs.oracle.com/javase/specs/jls/se17/html/jls-17.html#jls-17.4.5)。
