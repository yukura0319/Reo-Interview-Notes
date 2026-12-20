# LangGraph Checkpointer 与 Store

## 1. LangGraph 里的 Checkpointer 和 Store 有什么区别？

假设用户在会话 A 里让 Agent 排查会员名单导入失败的问题，查到一半又说“以后回答都先说结论”。

第二天用户回到会话 A，问“昨天查到哪了？”，需要 **Checkpointer 恢复这段会话的执行状态**。如果用户新开会话 B 问怎么导出订单，仍然希望先看到结论，就可以**从 Store 里读取跨会话的偏好**。

| 对比项 | [Checkpointer](https://docs.langchain.com/oss/python/langgraph/checkpointers) | [Store](https://docs.langchain.com/oss/python/langgraph/stores) |
| --- | --- | --- |
| 保存什么 | 图的状态快照和执行进度，如消息、节点输出、中断信息 | 应用决定保留的数据，如用户偏好、项目约束、历史案例 |
| 怎么定位 | 用 `thread_id` 找到会话，指定 `checkpoint_id` 可以查看某个历史快照 | 用 `namespace` 划分范围，范围内用 `key` 定位记录 |
| 谁来写 | 配置后由 LangGraph 在执行步的边界自动保存快照 | 节点、工具或应用代码显式调用 `put` |
| 怎么读 | 延续会话时加载状态，也可以用 `graph.get_state`、`graph.get_state_history` 查看 | 用 `get` 读指定记录，用 `search` 查找符合条件的记录 |
| 典型用途 | 多轮对话、人工审核后继续执行、故障恢复、历史回放 | 跨会话个性化、复用以前的排查经验 |
| PostgreSQL 实现 | `PostgresSaver` | `PostgresStore` |

两者都可以把数据存到 PostgreSQL。即使 Checkpointer 保存了用户说过的每一句话，新会话 B 也不会自动加载会话 A 的消息。

## 2. 怎么让两个会话共用偏好，又不把聊天记录混在一起？

关键是**两个会话用不同的 `thread_id`，读写偏好时用同一个用户的命名空间**。

![会话 A 和 B 各自恢复自己的状态，只有明确写入用户偏好区的“先说结论”才被两个会话共用](images/03-checkpointer-store.svg)

以 Python 版 LangGraph 为例，假设已经初始化了图和两种存储组件，可以在[编译图时同时传入两者](https://docs.langchain.com/oss/python/langgraph/persistence)。

```python
graph = builder.compile(checkpointer=checkpointer, store=store)
config_a = {"configurable": {"thread_id": "import-101"}}
config_b = {"configurable": {"thread_id": "export-102"}}
```

会话 A 处理完用户的偏好设置后，会话 B 就可以按同一个键读取。下面两次操作分别发生在两个会话里。

```python
namespace = (tenant_id, user_id, "preferences")

# 会话 A，用户明确要求以后先说结论
store.put(namespace, "reply_style", {"conclusion_first": True})

# 会话 B，生成答复前读取当前偏好
item = store.get(namespace, "reply_style")
conclusion_first = item is not None and item.value["conclusion_first"]
```

如果把 `thread_id` 也放进这个偏好的命名空间，换会话就查不到了。反过来，如果所有用户都用 `("preferences",)` 和同一个 `"reply_style"`，后写入的用户就会覆盖前一个人的设置。

所以租户和用户 ID 要从服务端已验证的身份里取。读取会话状态前，也要检查当前用户有没有权限访问这个 `thread_id`。

## 3. 配好了 Store，为什么大模型还是没按偏好回答？

上面的代码只读出了一个布尔值。哪怕 `conclusion_first` 是 `True`，如果生成答复的节点仍然只把用户问题发给大模型，模型怎么知道要先说结论？

可以在组装模型输入时判断这个值。如果为真，就在本次调用的指令里加上“先给出结论，再解释原因”。至于会话 A 的导入日志，跟导出订单没关系，就不用带过来。

Checkpointer 也一样。恢复出来的 State 里可能有重试次数、待执行节点需要的参数等信息。程序可以用它们决定下一步怎么走，没必要把整份快照都发给模型。

## 4. 如果把会话恢复到昨天，Store 里的偏好也会跟着回退吗？

不会。假设昨天会话 A 里设置的是“先说结论”，今天用户在会话 B 里改成了“先讲过程”。从昨天的 [Checkpoint 重新执行](https://docs.langchain.com/oss/python/langgraph/use-time-travel)时，如果后面的节点再次调用 `store.get`，读到的就是今天更新后的值。

如果排查的是“昨天为什么先说结论”，我会查看昨天实际发给模型的指令。需要复现当时的输入时，可以把那次实际用到的偏好值保存在 State 里，回放时明确使用这个值。只保存 Store 的 key，再查一次就可能变了。
