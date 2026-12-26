# IoC 与 AOP

## AOP

### 1. 什么是AOP？

AOP（面向切面编程）是一种编程思想，用于将多个业务方法中重复的公共逻辑抽取出来，例如日志记录、事务管理等。

Spring AOP 通过动态代理，在不修改原有业务方法的情况下，在方法执行前后加入这些公共逻辑，从而减少重复代码，降低业务逻辑与公共逻辑之间的耦合。

## IoC 与代理调用

### 1. IoC 和 AOP 分别解决什么问题？

IoC（控制反转）把对象创建和依赖组装交给容器，依赖注入是常用实现。AOP 把事务、计时等跨多个方法的行为集中到切面。

假设 OrderService 要用支付服务。自己在构造器里 new 出具体实现，换一种支付方式就要修改订单代码。把构造参数声明成支付接口，让容器选择并传入实现，测试时也就能传入替身。容器管理的这些对象叫 Bean。

### 2. 容器怎么让多个方法共用一段计时代码？

先用切点描述要拦截哪些方法，再用通知描述调用前后要做什么。Spring 创建 Bean 时可以为匹配的对象生成代理。调用者拿到代理，环绕通知记录开始时间，调用 proceed 继续执行，在 finally 里记录耗时。

Spring AOP 可以使用 JDK 接口代理或 CGLIB 子类代理。目标对象内部直接调用自身方法时，调用没有再次经过代理，相应通知也就不会重新触发。

![调用者，容器注入的代理，计时通知，业务方法](images/01-spring.svg)

参考 [Spring 代理机制](https://docs.spring.io/spring-framework/reference/core/aop/proxying.html)、[IoC 容器](https://docs.spring.io/spring-framework/reference/core/beans/introduction.html)。
