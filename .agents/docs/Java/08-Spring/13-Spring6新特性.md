# Spring6新特性

## Spring6新特性

### 1. Spring Framework 6.0 升级时要注意什么？

Java 基线提升到 17，迁移到 Jakarta EE 9 及以上命名空间，增加 AOT 和原生镜像支持，并引入 HTTP 接口客户端等能力。

假设旧项目依赖 javax.servlet.Filter。只把运行时换成 JDK 17 还不够，Spring 6 的 Web 组件使用 jakarta.servlet 类型。要一起检查容器、过滤器、校验和持久化依赖。Java SE 自身的 javax.sql 等包不用机械替换。

### 2. AOT 为什么会影响反射调用？

常规启动时可以动态分析配置和创建代理。提前处理把部分工作挪到构建期，原生镜像还需要预先知道哪些类型、资源和代理会在运行时使用。按字符串拼类名的代码可能需要显式提供运行时提示，并用实际镜像验证。

HTTP 接口客户端则允许用 HttpExchange 等注解描述远程调用，由代理执行请求。升级时应区分 Spring Framework 的能力和 Boot 3 提供的默认配置。

参考 [Spring Framework 6 变化](https://github.com/spring-projects/spring-framework/wiki/What's-New-in-Spring-Framework-6.x)。
