# SpringBoot优雅停机

## SpringBoot优雅停机

### 1. Spring Boot 怎么优雅停机？

应用上下文关闭时让 Web 服务器停止接收新工作，给正在处理的请求留出完成时间，再按生命周期释放资源。

假设发布时还有一个导出请求正在写响应。直接强制结束进程会中断下载。部署端可以先摘除流量，等待路由变化生效，再发送正常终止信号，让 JVM 关闭钩子触发上下文关闭。

![摘除流量，收到终止信号，等待在途请求，释放资源](images/12-spring.svg)

### 2. 超时设成 30 秒，就一定能在 30 秒内停完吗？

以 Boot 3.4 为例，内嵌服务器默认启用优雅停机，可显式设置 `server.shutdown=graceful`。`spring.lifecycle.timeout-per-shutdown-phase=30s` 限制每个停机阶段的等待时间。多个阶段加起来可能更长，外部平台的终止宽限期要留出余量。

消息消费、定时任务和自建线程池还要单独停止接收任务、等待执行结束或安排补偿。验证时让一个慢请求跨过停机时刻，检查它能否完成以及新请求如何处理。

参考 [Boot 3.4 优雅停机](https://docs.spring.io/spring-boot/3.4/reference/web/graceful-shutdown.html)。
