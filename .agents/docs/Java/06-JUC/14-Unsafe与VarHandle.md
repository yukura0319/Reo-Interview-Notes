# Unsafe与VarHandle

## Unsafe与VarHandle

### 1. Unsafe 提供了哪些能力？为什么业务代码很少直接用？

Unsafe 是 JDK 内部的底层接口，涉及内存访问、原子操作和线程挂起等。常规并发更新优先用原子类或 VarHandle。

假设只想把某个对象的状态从待处理改为处理中。用底层内存偏移访问字段，需要自己保证对象、位置和数据类型匹配。内部 API 的可用性还受 JDK 实现和模块访问限制。

### 2. VarHandle 怎么表达这个操作？

通过 MethodHandles.lookup 的 findVarHandle 指定声明类、字段名和字段类型，得到通过访问检查的变量句柄。对实例字段调用 `handle.compareAndSet(task, 0, 1)`，只有预期值匹配才更新。

同一个句柄还支持普通、volatile 和获取释放等访问模式。只需要一个独立计数器时，AtomicInteger 更直接。

参考 [VarHandle 访问模式](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/invoke/VarHandle.html)。
