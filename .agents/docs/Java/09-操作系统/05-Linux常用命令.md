# Linux常用命令

## Linux常用命令

### 1. Linux 服务响应慢，常用哪些命令定位？

先分清 CPU、内存、磁盘和网络哪个资源异常，再定位进程、线程和对应时间段的日志。

假设接口突然超时。先用 uptime 和 top 看负载、CPU 与进程。负载还包含不可中断睡眠的任务，数值高不一定是 CPU 忙。用 `ps -eo pid,stat,pcpu,rss,comm --sort=-pcpu` 看进程，再用 `top -H -p 1234` 看假设进程 1234 的线程。

### 2. CPU 不高，下一步看什么？

看 `free -h` 的 available 和 `vmstat 1` 后续采样的换入换出。用 `df -h` 看文件系统容量，`df -i` 看 inode，`du -sh ./logs` 看日志目录。容量和延迟是两回事，有 iostat 时再看 `iostat -xz 1` 的等待时间。

用 `ss -lnt` 确认监听端口，用 `ss -s` 看连接概况。再用 `tail -n 200 app.log` 查看最近日志，按请求编号用 `grep -F` 查同一次请求。比较相同时间窗口里的证据，避免从一次快照下结论。

参考 [ps 字段与排序](https://man7.org/linux/man-pages/man1/ps.1.html)、[top](https://man7.org/linux/man-pages/man1/top.1.html) 和 [ss](https://man7.org/linux/man-pages/man8/ss.8.html)。
