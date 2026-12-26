# Autowired与Resource

## Autowired与Resource

### 1. @Autowired 和 @Resource 怎么选择注入对象？

Autowired 以类型匹配为基础，可以配合 Qualifier。Spring 对 Resource 默认按字段名或属性名查找，没显式指定名称时还可按类型回退。

假设 Payment 有 aliPay 和 cardPay 两个 Bean。字段名为 cardPay，使用 `@Resource` 时先查同名 Bean。明确写 `@Resource(name = "aliPay")` 后就按这个名字查找，如果没有对应 Bean，不能指望再按类型选另一个。

### 2. 构造器注入怎么指定实现？

在构造参数上写 `@Qualifier("aliPay") Payment payment`。Autowired 先找类型相容的候选，再结合限定条件、首选标记等判断，不能唯一确定时会报错。只有一个构造器通常可以省略 Autowired。

Resource 常用于字段和 setter。Spring 6 使用 jakarta.annotation.Resource，迁移时要核对注解导入路径。

参考 [Resource 解析规则](https://docs.spring.io/spring-framework/reference/core/beans/annotation-config/resource.html)、[Autowired 注入规则](https://docs.spring.io/spring-framework/reference/core/beans/annotation-config/autowired.html)。
