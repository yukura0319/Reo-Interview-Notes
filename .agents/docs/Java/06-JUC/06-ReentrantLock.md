# ReentrantLock

## ReentrantLock

### 1. ReentrantLock 和 synchronized 怎么选？

两者都可重入。需要限时获取、可中断等待、公平策略或多个条件队列时，可以用 ReentrantLock。

假设拿不到库存锁时最多愿意等 50 毫秒。用 `tryLock(50, TimeUnit.MILLISECONDS)`，返回 false 就走超时分支。只有拿到锁才进入 try，并在 finally 调用 unlock。否则既可能误解锁，也可能因异常把锁一直占着。

### 2. 没抢到锁的线程怎么等？

OpenJDK 的实现基于 AQS，也就是抽象队列同步器。状态值为零时可以尝试原子地改成一并记录持有者，同一线程重入再增加计数。竞争失败的线程可以排队、挂起。持有者完全释放后，后继被唤醒再尝试获取。

公平模式倾向于排队更久的线程。无参 tryLock 仍可以插队。条件等待还可以用不同 Condition 分开等待队列非空和队列未满。

参考 [ReentrantLock](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html)。
