# Bean作用域

## Bean作用域

### 1. Spring Bean 有哪些作用域？单例一定线程安全吗？

singleton 在每个容器中按 Bean 定义复用实例，prototype 每次向容器请求时创建新实例。Web 环境还支持请求、会话、应用和 WebSocket 作用域。

假设把当前用户编号保存在单例服务的字段中。甲请求刚写完，乙又覆盖了这个字段，甲继续读就可能拿到乙的值。容器保证复用实例，无法替业务字段保证线程安全。请求数据通常用方法参数或局部变量传递。

### 2. 单例注入 prototype 后，每次调用都会拿到新对象吗？

普通构造注入只在创建单例时解析一次，后续调用复用已经注入的对象。需要按次获取时可以注入 ObjectProvider，在每次使用时调用 getObject。

request 在同一 HTTP 请求内共享，session 跨同一会话的请求共享。把短作用域对象注入长寿命 Bean 时，也可以通过作用域代理在调用时定位当前实例。

参考 [Bean 作用域](https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html)。
