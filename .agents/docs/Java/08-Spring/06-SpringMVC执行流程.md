# SpringMVC执行流程

## SpringMVC执行流程

### 1. Spring MVC 怎么把请求交给 Controller 并返回 JSON？

DispatcherServlet 统一分发请求，HandlerMapping 找到处理器，HandlerAdapter 负责调用，返回值处理器选择消息转换器写响应。

假设请求 `GET /orders/42`。DispatcherServlet 向映射器查询，匹配到订单控制器方法和拦截器。适配器通过参数解析器取出路径变量，把字符串 42 转成 Long，再调用方法。如果参数转换失败，请求可能还没进入业务方法就被异常解析器处理。

![统一入口，查找控制器，解析参数并调用，转换响应](images/06-spring.svg)

### 2. 返回的是订单对象，谁把它变成 JSON？

RestController 包含 ResponseBody 语义。返回值处理器根据内容协商和可用的 HttpMessageConverter 选择合适的转换器，例如用 Jackson 把订单写为 JSON。

普通 Controller 返回视图名时，可以通过 ViewResolver 找到视图，再结合模型渲染页面。两种方式共用前面的请求分发流程。

参考 [DispatcherServlet 处理过程](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/sequence.html)。
