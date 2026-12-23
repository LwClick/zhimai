# 一次贡献可以只改一个事实

内容纠错请附对应页面、原始资料链接和可核对的位置。增加知识页时，优先复用现有页面。提交前检查资料公开范围和素材授权。

## 写给准备自学的读者

- 标题点明这篇讲什么。摘要给读者一个继续读下去的理由。正文补上经过、原因和证据，删掉复述标题的开场和末尾的空泛总结。
- 人物、地点和动作写具体。比如把“上海和嘉兴在这里指向同一次会议”改成“上海会场遭到搜查后，代表们转到嘉兴南湖的一艘游船上继续开会”。出处见[一大笔记](content/notes/cpc-01.md)。
- 少用“让我们一起探索”“理解这一点至关重要”之类的引导语。有问题就直接讲清楚，避免每一节都套成问答。口吻自然，专有名词和文件名保留原称。
- 自测尽量只考一处容易混淆的知识，答案说明依据。案例前后沿用同一组人、数字和约定。比如“暂停派发”与“自动回滚”分别如何验收，可看[范围管理案例](content/notes/scope-boundary.md)。
- 优先核对原始文件、官方档案或研究机构资料。给出能直达相关段落的链接或在来源名称中标出章节。区分事实、转述和自拟情境。不同资料说法不一时标明分歧，不能核实的留在草稿中。
- 引用已有段落前，单独读一遍。读者从另一专题进入时也应知道说的是谁、哪一年、哪份文件。改二级标题前检查所有引用它的 `focus`。

## 添加一页

在 `content/notes/` 新建 Markdown。ID 使用小写英文、数字和连字符，换标题保留 ID。例子采用自拟练习。

```markdown
---
id: release-practice
title: 如何判断发布已经完成？
summary: 区分安装记录与业务验收。
original: true
quiz:
  q: 客户已确认范围，是否意味着交付物也完成了验收？
  a: 范围说明约定要做什么，验收还需要检查实际交付结果。
---
## 现场演练

在自己的项目里找一条约定，写出可以验收它的证据。
```

史实与外部资料请提供 `sources`，每条包含 `label` 和 `url`。只有自拟内容可以用 `original: true` 代替出处。日期可选，参考[二大笔记](content/notes/cpc-02.md)，用引号保留年、月、日精度。正文采用 Markdown，禁用嵌入 HTML 和图片加载。自测题可选。

## 给一篇笔记配图

在 Markdown 文件头里加一个可选的 `visual`，填写 `title`，按下表选择一种类型。各项用纯文本，图中文字也要有出处。自拟分工应标明性质。

| 类型 | 字段 | 示例 |
| --- | --- | --- |
| `organization` 组织结构 | `root` 为组织名，`groups` 中每组填 `name` 和职责列表 `duties` | [项目组分工](content/notes/scope-breakdown.md) |
| `relations` 人物关系 | `links` 每项按 `from`、`action`、`to` 写明谁对谁做了什么 | [验收交接](content/notes/scope-check.md) |
| `comparison` 知识对比 | `columns` 填两个对象，`rows` 每行依次填比较项、左侧说明、右侧说明 | [暂停与回滚](content/notes/scope-boundary.md) |

图在全文末尾显示，只引用某个 `focus` 段落时省略。保留正文里的关键信息，避免读者必须靠颜色或箭头才能理解。

## 让读者找到它

在 `content/topics/` 的 YAML 中添加一项，例如在 [scope.yaml](content/topics/scope.yaml) 的 items 末尾增加：

```yaml
  - ref: release-practice
    label: 发布验收
```

专题用 `outline` 按作者编排，或 `timeline` 按起始日期排序，未定年条目放最后。可选主题有 lake、book、blocks、globe。使用 `focus` 只展示一个二级标题下的内容，可在专题条目中覆盖 quiz。使用 `explore` 指向也包含同一 ref 的另一专题。若引用的段落发生在另一个时间，可单独填写 `time`，该视图将使用新日期并省略原会议地点。参见 [charter.yaml](content/topics/charter.yaml)。

## 提交前

- 检查摘要、来源、标题层级和引用是否匹配。AI 可以协助整理，但请逐条核对原始出处。
- 运行 `npm run check && npm test && npm run build`，预览阅读与自测。
- 确认有权按 [MIT](LICENSE) 提交代码，按 [CC BY 4.0](content/LICENSE.md) 提交原创内容。不要提交私有资料、密钥或未经许可的转载。
