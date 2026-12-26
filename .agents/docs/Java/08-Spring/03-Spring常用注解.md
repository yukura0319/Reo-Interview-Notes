# Spring常用注解

## Spring常用注解

### 1. Spring 常用注解分别用在哪里？

组件扫描用 Component 及其派生注解，配置类中用 Bean 注册方法返回值，依赖注入常用 Autowired 和 Qualifier。

假设写一个查订单接口。用 `@RestController` 声明控制器，`@GetMapping` 指定路径和方法，`@PathVariable` 接收路径中的订单号。业务类用 `@Service`，持久层用 `@Repository`。它们要位于扫描范围内或通过其他方式注册。

### 2. 第三方类不能加注解怎么办？

可以在 `@Configuration` 类中写 `@Bean` 方法，创建并返回第三方客户端。容器也能为方法参数注入依赖。只有一个构造器时，通常无需再标注 `@Autowired`。多个实现同时匹配时，可以用 `@Qualifier` 缩小候选范围，或用 `@Primary` 标明首选实现。

参考 [组件扫描与注册](https://docs.spring.io/spring-framework/reference/core/beans/classpath-scanning.html)。
