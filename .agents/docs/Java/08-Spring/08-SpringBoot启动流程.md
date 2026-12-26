# SpringBoot启动流程

## SpringBoot启动流程

### 1. SpringApplication.run 做了哪些事？

准备环境并创建应用上下文，加载配置入口，刷新容器，调用启动任务，最后发布就绪事件。

假设把服务端口写在外部配置里。SpringApplication 先根据应用类型选择合适的上下文，准备 Environment，加载配置数据和命令行参数等属性来源。创建上下文后，把启动类作为配置来源注册进去。

![准备环境，刷新上下文，执行 Runner，发布就绪事件](images/08-spring.svg)

### 2. 什么时候真正创建服务对象并开始接收请求？

刷新上下文时，工厂后处理器解析配置、扫描组件、导入自动配置，注册 Bean 后处理器，创建非懒加载的单例并完成依赖注入、初始化和必要的代理包装。内嵌 Web 服务器也在刷新流程中创建和启动。

刷新成功后发布 ApplicationStartedEvent，再调用 ApplicationRunner 和 CommandLineRunner，完成后发布 ApplicationReadyEvent。所以端口开始监听时，启动任务可能还没有完成，流量接入要结合就绪状态。

参考 [SpringApplication 事件顺序](https://docs.spring.io/spring-boot/reference/features/spring-application.html)。
