# Skills 基础与渐进式披露

## 1. 什么是 Skill？

比如我每次让 Agent 帮我整理面试笔记，都得跟它说一遍，标题尽量用疑问句，回答简洁一点，遇到不好理解的知识点就举个例子。

这些要求每次都差不多，我就可以把它们写成一个 Skill。以后再让 Agent 整理笔记，它就可以按照里面的要求来写。

按照 [Agent Skills 官方规范](https://agentskills.io/specification)，一个 Skill 就是一个目录，里面至少要有一个 `SKILL.md` 文件。比如我建一个 `interview-notes` 目录，里面的 `SKILL.md` 可以这么写。

```markdown
---
name: interview-notes
description: 当用户需要把技术资料整理成面试笔记时，按个人写作风格改写成简洁的问答。
---

标题尽量用疑问句，能用两三句话讲清楚的就不要写一大段。
遇到抽象的知识点，先举一个简单的业务例子。
如果写的是项目笔记，参考 [项目笔记示例](references/project.md)，区分已经实现的功能和后续可以考虑的优化。
```

开头的 `name` 和 `description` 都是必填项。`name` 要和目录名一致，`description` 用来说明这个 Skill 能做什么、什么时候用。后面的 Markdown 正文才是具体怎么做。

## 2. 什么是渐进式披露？为什么要这么做？

假设我还写了几个 Skill，分别用来审查代码、生成单元测试、整理会议纪要。如果每次都把所有 Skill 的内容发给大模型，哪怕我只想整理一篇 Redis 笔记，代码审查的规则也会占用上下文。

所以，Agent 可以**先看有哪些 Skill，等用到了再看具体怎么做**。这就是[渐进式披露](https://agentskills.io/specification#progressive-disclosure)。

1. Agent 启动时，先加载各个 Skill 的 `name` 和 `description`。
2. 当我让它整理一篇 Redis 面试笔记时，它根据描述选中 `interview-notes`，再读取完整的 `SKILL.md`。
3. 如果写的是缓存穿透的原理，就没必要读项目笔记示例。只有写到项目里是怎么处理缓存穿透的，才需要再去读 `references/project.md`。

## 3. 为什么不把项目笔记示例直接写在 SKILL.md 里？

也可以。不过，**只要用到了这个 Skill，整个 `SKILL.md` 都会被加载**。如果把十几篇项目笔记都放进去，哪怕只写一道八股题，这些示例也会一起占用上下文。

所以我觉得，每次都要遵守的写作要求可以直接放在 `SKILL.md` 里。偶尔才用到的示例可以单独放在 `references/` 下，在正文里写清楚什么时候去读哪个文件就可以了。

同样，如果有现成的笔记模板，可以放在 `assets/` 下。用来检查笔记里有没有失效链接的脚本，可以放在 `scripts/` 下。这几个目录都是可选的。
