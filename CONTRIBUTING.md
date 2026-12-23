# 一次贡献可以只改一个事实

内容纠错请附对应页面、原始资料链接和可核对的位置。增加知识页时，优先复用现有页面。提交前检查资料公开范围和素材授权。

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
