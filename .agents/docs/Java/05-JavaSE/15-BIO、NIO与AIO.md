# BIO、NIO与AIO

## BIO、NIO与AIO

### 1. BIO、NIO、AIO 等待的是什么？

阻塞读取等操作返回，非阻塞通道配合 Selector 等就绪，异步读取通过回调或 Future 得知完成结果。

假设很多连接都很久才发一条消息。传统阻塞读可以让每个处理线程停在 read 上。换成非阻塞 SocketChannel，把多个通道注册到 Selector，一个线程先等哪些连接有事件，再对这些连接调用 read。没有数据时非阻塞读可能返回 0。

![非阻塞通道就绪后还要调用 read，异步操作完成后直接取结果](images/15-java.svg)

### 2. 收到可读通知，数据就已经到业务缓冲区了吗？

就绪只提示现在可以尝试读，实际读取还要调用者完成。AsynchronousSocketChannel 则在提交时就交出缓冲区，完成时通过回调或 Future 得到字节数。操作完成前不要复用缓冲区。三种写法都要处理短读和消息边界，NIO 通道本身也支持阻塞模式。

参考 [通道、选择器与异步操作](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/nio/channels/package-summary.html)。
