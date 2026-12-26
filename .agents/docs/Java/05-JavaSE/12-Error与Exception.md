# Error与Exception

## Error与Exception

### 1. Error 和 Exception 有什么区别？

两者都继承 Throwable。Error 多表示普通业务难以恢复的问题，Exception 表示应用可能需要处理的异常。

读取配置遇到 IOException，可以提示路径或按策略使用备用配置。如果连创建新对象的空间都不足，抛出 OutOfMemoryError，原地反复重试可能进一步消耗资源。

![Error 和 RuntimeException 分支不要求显式处理](images/12-java.svg)

### 2. catch Exception 能捕获 Error 吗？

不能，它们是两个分支。语法上可以捕获 Error，但普通业务不宜吞掉严重错误后继续假装成功。Exception 里也有不要求显式处理的 RuntimeException，所以不能把 Exception 全部归为检查型异常。

参考 [异常体系](https://docs.oracle.com/javase/specs/jls/se17/html/jls-11.html#jls-11.1.1)。
