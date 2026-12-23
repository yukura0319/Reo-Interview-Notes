# Checkpoint 与状态管理

## 1. LangGraph 里的 Thread、Checkpoint 和 Store 分别解决什么问题？

假设用户开了两个会话，一个在问星愿季为什么扣了两笔积分，另一个在查快递。积分申诉还在等人工审核，这时候用户在快递会话里问“到哪了？”，显然不能接着讲积分。但如果用户之前说过“以后先说结论，再解释原因”，两个会话都可以沿用这个偏好。

- **Thread** 用来区分接着哪段对话处理。积分申诉和快递查询各用一个 `thread_id`。
- **Checkpoint** 记录某个 Thread 在某一步的执行状态。比如积分申诉查到了哪些规则，接下来该执行哪个节点。
- **Store** 用来保存需要跨会话复用的信息，比如这个用户的答复偏好。

同一个 Thread 可以有多个 Checkpoint。用户切回积分会话时，可以接着原来的进度处理。新开一个会话，也可以从 [Store](https://docs.langchain.com/oss/python/langgraph/stores) 里读到偏好，但不会自动带上之前的申诉进度。

## 2. 为什么不直接把用户 ID 当成 thread_id？

如果每个用户只有一段连续的对话，这么做也可以。但上面的两个会话都属于同一个用户，用用户 ID 当 `thread_id`，查快递时就可能把积分申诉的状态也加载进来。

以 Python 版 LangGraph 为例，给图配置好 Checkpointer 后，可以这样查积分会话的状态。

```python
config = {"configurable": {"thread_id": "points-101"}}
snapshot = graph.get_state(config)
```

这里的 `points-101` 是会话标识。同一段对话可以多次调用图，每次都传这个 ID。默认取最新的快照，指定 `checkpoint_id` 就可以查看这个会话过去某一步的状态。

所以 `user_id` 用来区分是谁，`thread_id` 用来区分这个人的哪段会话。服务端还得校验当前用户能不能访问这段会话。

## 3. Checkpoint 是每执行完一个节点就保存一次吗？

如果几个节点串行执行，看起来确实是这样。但在 LangGraph 的 Graph API 里，完整的 [Checkpoint](https://docs.langchain.com/oss/python/langgraph/checkpointers) 是在**每个执行步（Super-step）的边界**生成的。同一步里可以有多个节点并行执行。

还是拿上一篇的积分申诉来举例。查订单和查活动规则同时执行，假设订单已经查到了，查规则却超时了。那恢复时还要再查一遍订单吗？

![查订单和查规则属于同一个执行步，恢复时复用已保存的订单结果，只重跑查规则的节点，两边成功后才形成下一份完整快照](images/02-checkpoint.svg)

如果订单节点的输出已经保存，就不用重查。节点完成时，Checkpointer 会先把它的输出单独记下来，这类还没合并进下一份完整快照的写入叫 **Pending Writes**。在同一个 Thread 上用 `graph.invoke(None, config)` 恢复这次失败的执行，LangGraph 就能复用订单结果，只重跑查规则的节点。

等两边都成功了，才把结果合并到 State，生成下一份完整快照。此时查看 `snapshot.values` 能看到订单和规则，`snapshot.next` 则告诉我们下一步要执行判断节点。

## 4. 有了 Checkpoint，服务重启后就一定能恢复吗？

还得看 Checkpoint 存在哪。Checkpoint 是保存下来的快照，Checkpointer 负责读写这些快照。用 `InMemorySaver` 做本地测试，进程一退出，内存里的快照也就没了。

如果人工审核可能要等一天，可以用 `PostgresSaver` 把检查点存到 PostgreSQL。服务重启后，重新连接原来的数据库，用同一个 `thread_id` 找回进度，再按[上一篇的审核流程](<01-LangChain 与 LangGraph.md>)传入审核结果。

## 5. 能不能回到之前某一步，看看 Agent 为什么答错了？

可以先用 `graph.get_state_history(config)` 查看历史快照。比如 Agent 只解释了第一笔积分，先看生成答复前的快照里有没有第二条规则。如果当时就没查到，优先排查检索。如果已经查到了，再看生成答复时有没有把这条规则传给模型。

如果想试试补上规则以后能不能答对，可以用 `graph.update_state` 在那份历史快照上补充规则，再用返回的配置继续执行。这样会产生一条[新的执行分支](https://docs.langchain.com/oss/python/langgraph/use-time-travel)，原来的记录还在，方便比较两次结果。

要注意，**查看快照和从快照重新执行是两回事**。后者会再次调用后续的大模型和工具。如果原流程已经发过通知，回到发送前的快照也撤不回那条通知，重新执行反而可能再发一次。

## 6. Checkpoint 也能存到数据库，为什么还要用 Store？

假设用户在积分会话里说“以后先说结论”。即使这句话已经跟着 Checkpoint 存到了数据库，查快递时加载的是另一个 Thread 的状态，还是看不到这句话。

如果希望新会话也能用上这个偏好，可以把它单独写入 Store。比如用用户 ID 和数据类型组成命名空间（namespace），再用 key 区分具体是哪条偏好。

```python
namespace = (user_id, "preferences")
store.put(namespace, "reply_style", {"conclusion_first": True})
```

查快递时，程序用同一个用户的 `namespace` 和 `"reply_style"` 调用 `store.get`，把读到的偏好放进模型上下文。换一个用户，就换到对应的命名空间。

所以我会按**换个会话还需不需要这条信息**来判断。比如“这次申诉补查了两次”留在当前 Thread 里就行，“以后都先说结论”才值得单独存到 Store。
