# SpringBoot自动装配

## SpringBoot自动装配

### 1. Spring Boot 自动装配为什么会生效？

EnableAutoConfiguration 导入候选自动配置，再根据类路径、配置项和已有 Bean 等条件决定注册哪些定义。

假设应用引入一个客户端 starter，依赖里带了客户端类和自动配置模块。Boot 3 中 `@SpringBootApplication` 包含 `@EnableAutoConfiguration`。导入选择器从依赖包的 `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` 收集候选配置类。

### 2. 自己声明一个客户端后，为什么默认实现消失了？

假设配置类用 ConditionalOnClass 检查客户端是否存在，工厂方法又用 ConditionalOnMissingBean 检查是否已经有同类型 Bean。用户定义先被处理，第二个条件不成立，默认工厂就退让。没有这个条件的配置不会自动退让。

业务组件扫描从指定包查找组件，自动配置通过候选清单导入。排查时启用 debug 查看条件评估报告，确认哪项条件没有满足。

![读取候选清单，检查依赖类，检查已有 Bean，按条件注册](images/05-spring.svg)

参考 [自动配置候选与条件](https://docs.spring.io/spring-boot/reference/features/developing-auto-configuration.html)。
