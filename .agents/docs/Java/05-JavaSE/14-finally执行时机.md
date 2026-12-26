# finally执行时机

## finally执行时机

### 1. finally 中的代码一定会执行吗？

正常离开 try 或因 return、异常退出时会执行 finally。进程被终止或 try 一直没退出时，无法保证执行。

假设 try 中先令 x 为 1，再执行 return x，finally 中把 x 改成 2。返回表达式先求值，保存了整数 1。执行完 finally 后，调用者拿到的仍是 1。如果返回的是引用，再修改它指向的对象，调用者则可能看到变化。

### 2. 如果 finally 自己也 return 呢？

它会覆盖先前的返回或异常，导致原来的失败被隐藏。资源实现 AutoCloseable 时优先用 try-with-resources。若业务和关闭都失败，业务异常通常保留为主异常，关闭异常可从 getSuppressed 取到。

参考 [try 与 finally 的执行规则](https://docs.oracle.com/javase/specs/jls/se17/html/jls-14.html#jls-14.20.2)。
