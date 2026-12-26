# Spring 事务管理

## 事务管理

### 1. Spring 中事务失效的场景有哪些？

假设用户 A 给用户 B 转账 100 元，扣款成功了，但是给 B 加钱时抛了异常。转账方法上明明加了 `@Transactional` 注解，为什么 A 的余额还是少了 100 元呢？

**1. 方法内部捕获了异常，没有继续往外抛。**

如果我们在 `catch` 中只打印了异常日志，就直接返回了，那么在 Spring 看来，这个方法正常执行完了，事务就可能提交。

所以，如果希望转账失败时回滚，记录完日志后还要把异常抛出去。

**2. 异常抛出去了，但是抛的是检查型异常。**

默认情况下，Spring 遇到 `RuntimeException` 及其子类或者 `Error` 及其子类才会回滚。如果抛出的是检查型异常，例如 `IOException`，默认就不会回滚。

这时可以在转账方法上加上 `@Transactional(rollbackFor = IOException.class)`。如果希望所有 `Exception` 及其子类都能触发回滚，也可以配置 `rollbackFor = Exception.class`。

**3. 方法的访问权限导致 Spring 代理拦截不到这次调用。**

前两种情况是事务开启了，但是没有回滚。如果把 `@Transactional` 加在一个 `private` 方法上，Spring 代理拦截不到这个方法的调用，也就没法通过这个注解开启事务。

一般把 `@Transactional` 加在对外提供的 `public` 方法上，通过 Spring 生成的代理对象来调用。

> 事务方法一定要用 `public` 修饰吗？  
> 这要看用的是哪种代理。使用 JDK 动态代理时，事务方法必须是代理接口中声明的 `public` 方法。使用 CGLIB 代理时，从 Spring 6.0 开始，默认也支持 `protected` 和包访问权限的方法。

## 事务边界与传播

### 1. Spring 声明式事务如何工作？传播行为怎么选？

代理在调用前按传播行为获取事务，正常返回时安排提交，异常时依据回滚规则处理。REQUIRED 通常加入已有事务，REQUIRES_NEW 使用独立事务。

还是看转账。扣款和入账都必须成功，可以让外层转账方法开启事务，内层两个服务用默认 REQUIRED 加入同一物理事务。参与者使用同一事务管理器管理的数据源，任何一步将事务标记为只能回滚，外层正常返回也无法提交，可能收到 UnexpectedRollbackException。

### 2. 如果失败记录必须独立保留呢？

可以让另一个 Bean 的代理方法用 REQUIRES_NEW。它挂起外层事务，独立提交记录，再恢复外层事务。外层连接可能仍被占用，连接池还得支持内层申请。

NESTED 在支持保存点的事务管理器下可以只撤销内层修改，外层如果最终回滚，内层结果仍保不住。传播行为解决是否共用事务，隔离级别解决并发事务彼此能观察到什么。

![代理开启事务，扣款成功，入账抛运行时异常，回滚扣款](images/02-spring.svg)

参考 [事务传播行为](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html)。
