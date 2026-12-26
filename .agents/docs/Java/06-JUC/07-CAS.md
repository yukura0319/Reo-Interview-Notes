# CAS

## CAS

### 1. CAS 如何保证原子更新？什么是 ABA？

比较并交换把比较当前值和按条件写入合为一个原子操作。值不符合预期时失败，调用者决定是否重试。

最后一件库存，甲乙都拿到预期值 1。甲执行 `compareAndSet(1, 0)` 成功。乙执行同样操作时实际值已是 0，只能失败。乙要重读库存，发现售罄就退出，不能盲目重试扣减。

### 2. 如果值又从 0 变回 1 呢？

CAS 只看比较时的值，看不出期间的变化，这就是 ABA。如果只在意当前库存，补货后再次购买可能完全合理。如果要求仍是原来那批货，可以把值和版本一起更新，例如用 AtomicStampedReference。

竞争激烈时反复失败会耗费 CPU，重试逻辑里也不能随意夹带发通知等外部副作用。

![读到 A 版本 1，改成 B 版本 2，改回 A 版本 3，旧版本不匹配](images/07-juc.svg)

参考 [原子比较与更新](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html)。
