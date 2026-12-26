# JDK新特性

## JDK新特性

### 1. 从 Java 8 到 21，有哪些新特性值得讲？

Java 8 引入 Lambda 和 Stream，10 支持局部变量类型推断，16 正式引入 record，17 正式引入密封类，21 正式支持模式匹配 switch 和虚拟线程。

假设有一批订单要筛选、提取编号再汇总。Java 8 可以把条件写成 Lambda，交给 Stream 的 filter，再用 map 取编号。中间操作通常是惰性的，遇到 collect 这样的终止操作才开始遍历。Java 10 的 var 可以缩短局部变量声明，编译器仍然确定了静态类型。

### 2. record 和密封类能一起用吗？

假设支付结果只有成功和失败，可以用 sealed interface 限定直接实现类，让两个 record 分别保存流水号和失败原因。record 自动提供访问器及基于组件的相等性等方法，但里面的列表仍然可能被修改。Java 21 可以在 switch 里匹配这两类结果，让编译器检查分支是否完整。

另一个独立变化是 [Java 21 虚拟线程](https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html)。大量任务等待网络时，虚拟线程在许多阻塞点能让出承载线程。它不增加 CPU 核数，也不能替数据库连接池扩容。

参考 [各版本语言变化](https://docs.oracle.com/en/java/javase/21/language/java-language-changes.html)。
