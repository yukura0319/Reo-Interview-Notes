# String底层实现

## String底层实现

### 1. String 底层是 char 数组还是 byte 数组？

OpenJDK 8 用 char 数组，OpenJDK 17 用 byte 数组和 coder。开启紧凑字符串后，能用 Latin-1 表示的整串可按单字节保存。

假设字符串是 ABC，紧凑表示只需要三个字节保存内容。换成 A中C，整串改用 UTF-16 表示，内容需要六个字节。这里没算对象头、数组头和对齐空间。

### 2. 换成 byte 数组，length 就返回字节数了吗？

没有。length 仍按 UTF-16 代码单元计数。一个超出基本多文种平面的表情通常要用两个代码单元，length 得到 2。想按 Unicode 码点统计可以用 codePointCount，组合表情还可能包含多个码点。写入文件时使用的 UTF-8 等编码又是另一个选择。

参考 [String 字段与编码](https://raw.githubusercontent.com/openjdk/jdk17u/master/src/java.base/share/classes/java/lang/String.java)。
