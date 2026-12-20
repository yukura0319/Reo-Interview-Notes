# LangChain 与 LangGraph

## 1. 什么时候用 LangChain，什么时候用 LangGraph？什么情况下要自研？

我觉得主要看**框架提供的执行流程够不够用**。

假设要做一个客服 Agent，用户问“星愿季退了一件商品，为什么扣了两笔积分？”

可以用 LangChain 的 `create_agent`，把大模型、查订单和查活动规则的工具配好，让大模型自己决定调用哪个工具、查几次、什么时候回答。

如果要求订单和活动规则必须并行查，查完两边才能判断，缺哪条规则就单独补查，涉及争议的答复还要等人工审核，我会直接用 LangGraph 把这些步骤和执行顺序定义出来。

以 Python 版 LangChain v1 为例，[它的 Agent 底层就运行在 LangGraph 上](https://docs.langchain.com/oss/python/langchain/overview#built-on-top-of-langgraph)，本身也支持工具调用循环和人工审核。即使只有审核这一个需求，用现成的中间件也能实现。

至于自研，比如公司要求在内网运行，可以先看能不能接入内部模型和工具。对调度延迟有要求，也要先压测，分清时间花在框架调度、模型推理还是工具调用上。如果瓶颈确实在调度上，现有框架又很难满足要求，再考虑自研调度部分。整套框架都自己写，后续的状态恢复、失败重试和执行记录也得自己维护。

## 2. LangGraph 为什么要用状态图？把几个函数串起来不行吗？

如果只是查订单、生成答复，顺着写就行了。麻烦的是，第一次查完发现少了一条规则，补查回来后，**怎么复用之前的订单信息，又从哪一步接着执行？**

比如查到退掉的商品对应一笔积分，但还解释不了第二笔积分为什么被扣。这时只要补查满额赠送的规则，再回到原来的判断步骤，没必要重新查订单。

![订单和规则并行查询，缺少规则时只补查规则再判断，资料齐全后按是否有争议决定要不要审核](images/01-state-graph.svg)

在 LangGraph 的 [StateGraph](https://docs.langchain.com/oss/python/langgraph/graph-api) 里，可以把这件事拆成三部分。

- **状态（State）** 保存用户问题、订单信息、查到的规则和补查次数。
- **节点（Node）** 负责做具体的事。比如查订单的节点读取订单号，返回 `{"order": order}`，只更新订单字段。
- **边（Edge）** 决定接下来执行哪个节点。比如补查完固定回到判断节点，判断完则根据结果走不同的分支。

这样，查订单的函数只管查订单。以后要调整哪些答复必须审核，改对应的判断和路由逻辑就行了。

## 3. 条件分支和循环怎么实现？

可以用 `add_conditional_edges` 给判断节点绑定一个路由函数。假设判断节点已经把缺少的规则和是否需要审核写进了 State，最多允许补查两次，路由可以这样写。

```python
def route(state):
    if state["missing_rule"]:
        return "lookup" if state["attempts"] < 2 else "review"
    return "review" if state["needs_review"] else "reply"

builder.add_conditional_edges("check", route, ["lookup", "review", "reply"])
builder.add_edge("lookup", "check")
```

这里的 `attempts` 初始为 0。补查节点每执行一次，就把新查到的规则和加 1 后的次数一起返回。哪怕没查到，也要更新次数，否则每次判断都还能继续查。

循环就是靠 `lookup → check` 这条边形成的。前面讲的 [ReAct](<../02-Agent范式/01-ReAct与Tool Use.md>) 也可以这么写。大模型返回工具调用请求就去执行工具，执行完把结果交回大模型，直到它给出最终答复，再走到 `END`。

## 4. 两个节点怎么并行执行？怎么等它们都查完？

假设请求里已经有订单号和活动名，查订单和查活动规则互不依赖，就可以从同一个起点连出两条边，让它们并行执行（Fan-out）。

```python
builder.add_edge(START, "get_order")
builder.add_edge(START, "get_rules")
builder.add_edge(["get_order", "get_rules"], "check")
```

最后一行把两个节点一起作为[这条边的起点](https://reference.langchain.com/python/langgraph/graph/state/StateGraph/add_edge)。即使订单先查完，也要等规则查完，才会执行判断节点（Fan-in）。

那两个节点同时更新 State，会不会互相覆盖？

一个写 `order`，另一个写 `rules`，两个字段可以分别更新。如果两个节点在同一个执行步里都往 `evidence` 字段写数据，默认就会报[并发更新错误](https://docs.langchain.com/oss/python/langgraph/errors/INVALID_CONCURRENT_GRAPH_UPDATE)。

如果希望把两边的证据都保留下来，可以在状态定义里把这个字段声明为 `evidence: Annotated[list[str], operator.add]`。这里的 `operator.add` 就是 Reducer，负责把列表拼起来。每个节点只返回自己新增的证据，否则历史内容也会被重复拼进去。

所以**等哪些节点执行完由边决定，同一个字段收到多份更新怎么合并由 Reducer 决定**。

## 5. 如果运行前不知道要查几笔订单，怎么办？

前面的条件边已经能动态选择下一步了。比如积分问题走积分子图，物流问题走物流子图。还有一种情况是，连同一个节点要执行几次都得等运行时才知道。

假设用户问“上周退的那几单，积分都扣对了吗？”先查出上周的退款订单，再为每个订单号创建一个 [Send](https://docs.langchain.com/oss/python/langgraph/use-graph-api)，比如 `Send("check_order", {"order_id": order_id})`。

路由函数返回这些 Send 对象，LangGraph 就能并行执行多次 `check_order`，每次拿到不同的订单号。最后按订单号汇总结果。这样不管查出几笔订单，图里都只需要定义一个核对订单的节点。

## 6. 人工审核可能要等一天，服务重启后怎么接着跑？

编译图时配置能把检查点保存到数据库的 [Checkpointer](https://docs.langchain.com/oss/python/langgraph/persistence)，执行时用 `thread_id` 标识这次处理流程。审核节点调用 `interrupt(draft)` 把待审核的答复交给外部，图就会暂停，不用一直占着工作线程等人回复。

审核完成后，用同一个 `thread_id` 调用 `graph.invoke(Command(resume=decision), config)`。LangGraph 加载之前保存的状态，**从审核节点的开头重新执行**。再次执行到 [interrupt()](https://docs.langchain.com/oss/python/langgraph/interrupts) 时，这次调用就会返回传进来的审核结果。

所以，如果把“发审核通知”写在 `interrupt()` 前面，恢复时就可能再发一次。可以把发通知拆到前一个节点，并用审核单号做幂等，避免重复通知。
