# 交替打印ABC

## 交替打印ABC

### 1. 三个线程如何按 ABC 顺序循环打印？

给三个线程各一个信号量，初始许可数分别为 1、0、0。每次取走自己的许可，打印后把许可交给下一个线程。

哪怕 C 先启动，它也要等许可。A 打完释放 B 的许可，B 打完再交给 C。许可可以保留，所以 B 晚一点启动也不会错过通知。下面假设打印五轮。

![A 取许可，打印 A 放行 B，打印 B 放行 C，打印 C 放行 A](images/11-juc.svg)

```java
import java.util.concurrent.Semaphore;

public class PrintABC {
    public static void main(String[] args) throws InterruptedException {
        Semaphore[] turn = {new Semaphore(1), new Semaphore(0), new Semaphore(0)};
        Thread[] threads = new Thread[3];
        for (int i = 0; i < 3; i++) {
            final int id = i;
            threads[i] = new Thread(() -> {
                for (int round = 0; round < 5; round++) {
                    turn[id].acquireUninterruptibly();
                    System.out.print("ABC".charAt(id));
                    turn[(id + 1) % 3].release();
                }
            });
            threads[i].start();
        }
        for (Thread thread : threads) thread.join();
    }
}
```

### 2. 最后一轮会不会多打印一个 A？

三个线程各自只执行五次，C 最后释放的许可没有人再取。这里用不可中断等待演示固定轮数，若支持取消，需要让三个任务一起退出，否则其中一个提前离开会让后继一直等待。

参考 [Semaphore 的许可语义](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/concurrent/Semaphore.html)。
