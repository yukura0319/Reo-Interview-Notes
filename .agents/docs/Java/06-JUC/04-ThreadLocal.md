# ThreadLocal

## ThreadLocal

### 1. ThreadLocal 怎么隔离数据？线程池里为什么要 remove？

以 OpenJDK 17 为例，每个线程持有自己的 ThreadLocalMap。同一个 ThreadLocal 在不同线程的表中可以对应不同的值。

假设请求甲在线程 1 中保存了用户编号。set 先取得当前线程，再把当前 ThreadLocal 作为键写入线程 1 的表。线程 2 调用同一个 get 查的是另一张表。隔离的是存储位置，如果两个线程存入同一个可变对象，内容仍然共享。

![请求甲写入，工作线程复用，请求乙读取，读到甲的值](images/04-juc.svg)

### 2. 键是弱引用，为什么还会保留旧数据？

表项弱引用键，却强引用值。键被回收后，旧值可能等到后续清理才释放。即使键一直存在，复用线程处理请求乙时也可能读到甲的编号。

最外层请求入口在 try 中设置上下文，在 finally 调用 remove。嵌套调用还要考虑恢复外层值。提交异步任务时，普通 ThreadLocal 不会自动跟着任务走。

参考 [ThreadLocalMap 源码](https://raw.githubusercontent.com/openjdk/jdk17u/master/src/java.base/share/classes/java/lang/ThreadLocal.java)。
