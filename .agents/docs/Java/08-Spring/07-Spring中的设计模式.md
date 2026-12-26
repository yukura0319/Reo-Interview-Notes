# Spring中的设计模式

## Spring中的设计模式

### 1. Spring 用到了哪些设计模式？

BeanFactory 提供工厂式访问，AOP 使用代理，Spring MVC 用适配器调用不同处理器，JdbcTemplate 用模板和回调组织数据库操作。

假设有十条不同 SQL。每次都要取得连接、执行语句、处理异常、释放资源，差别主要是 SQL 和结果如何映射。JdbcTemplate 保留公共流程，调用方用 RowMapper 描述一行数据怎么转成订单。

### 2. 适配器和代理有什么区别？

DispatcherServlet 需要调用不同形式的处理器，HandlerAdapter 把差异封装成统一的调用方式。事务代理则让调用者继续通过原服务接口下单，在调用前后增加事务行为。

判断模式时可以先问变化发生在哪里。行映射变了就替换回调，处理器调用约定变了就换适配器，需要给现有服务增加拦截逻辑时用代理。

参考 [JdbcTemplate 与回调](https://docs.spring.io/spring-framework/reference/data-access/jdbc/core.html)。
