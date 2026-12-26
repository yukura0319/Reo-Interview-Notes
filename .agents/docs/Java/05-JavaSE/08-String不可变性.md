# String不可变性

## String不可变性

### 1. String 为什么设计成不可变的？

内容稳定，字面量才能安全共享，作为哈希键时也不会因内容变化而失去原来的位置。

假设两个变量都指向字符串 abc。调用 `a.toUpperCase()` 得到 ABC，另一个变量看到的仍是 abc。即使把返回结果重新赋给 a，也只是换了 a 的指向。共享原字符串的代码无需协调谁先修改。

### 2. 数组字段加 final 就够了吗？

final 只限制字段重新赋值，数组元素仍可以修改。String 还限制继承，内部存储不对外提供可写入口，从外部可变数组构造时要隔离后续修改。内容稳定也让它可以缓存哈希值。

参考 [String 的不可变约定](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/String.html)。
