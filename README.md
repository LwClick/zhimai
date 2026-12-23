# 知脉 · ZhiMai

[在线阅读](https://lwclick.github.io/zhimai/) · [添加笔记与专题](CONTRIBUTING.md) · [当前进度](docs/STATUS.md) · [协作约定](AGENTS.md)

同一份 Markdown 笔记可以有几种读法。按年份读中共一大到二十大，或只看每次党章修订改了哪些条文。两个专题共用原文，各自保留自测题和学习记录。

![知脉专题插图，湖上的船与远山](public/lake.webp)

## 从哪里开始

| 专题 | 适合带着什么问题读 |
| --- | --- |
| [从一大到二十大](https://lwclick.github.io/zhimai/read/congress/cpc-01/) | 2035 年和本世纪中叶分别对应什么目标？ |
| [党章的演变](https://lwclick.github.io/zhimai/read/charter/cpc-02/) | 科学发展观写入党章和列入行动指南分别是哪一年？ |
| [项目范围管理](https://lwclick.github.io/zhimai/read/scope/scope-boundary/) | 用一次灰度升级，练习区分范围、交付和验收。自拟练习，非官方考题。 |
| [万维网的诞生](https://lwclick.github.io/zhimai/read/web/web-proposal/) | 第一款浏览器能写网页吗？ |

手机上，超过六节的专题会收起目录，点「目录」可展开跳转。长目录会自动定位到当前节。阅读页右上角可以切换小号、标准、大号和特大四档字号，选择保存在当前浏览器中。

按 ⌘ K 或 Ctrl K 搜专题、标题、摘要和年份。阅读完一节，先回想，再展开答案。标成「待复习」的内容会出现在「我的学习」。记录按专题和笔记保存在当前浏览器。修改文字不会清空进度，换设备或清理站点存储后需重新标记。

## 本地运行

使用 Node.js 24.16 或更高版本和 npm。站点基于 Astro、React 和 Tailwind CSS，内容在构建时解析，不需要数据库或模型密钥。

```sh
npm ci
npm run dev
```

提交前运行 `npm run check`、`npm test`、`npm run build`。用 `npm run preview` 查看静态构建。GitHub Actions 在主分支推送时按仓库名设置 SITE_BASE，发布 dist 目录。自行部署时请相应调整站点域名和仓库链接。

## 从个人笔记到公开内容

将一份无 YAML 文件头的 Markdown 复制成待审草稿，原件保留。相同短名与内容不会覆盖之前的编辑，内容改变会产生另一份草稿。可用环境变量 ZHIMAI_HOME 指定仓库外的个人目录，默认使用主目录下的 ZhiMai。

```sh
npm run draft -- "$HOME/ZhiMai/notes/example.md" example
```

脚本只读指定文件，不会自动上传或发布。检查 `~/ZhiMai/drafts/` 中的草稿，补上摘要和出处，移除私人资料，再按[贡献说明](CONTRIBUTING.md)加入公开仓库。不要把未获授权的教材、内部文档和 AI 生成的未核实资料放进 Git。

## 导出视频提纲

```sh
npm run --silent outline -- congress
```

替换为 `charter`、`scope` 或 `web` 可以导出其他专题。输出 JSON 包含笔记 ID、内容版本、摘要口播、问题和出处。每节暂分配 15 秒，实际时长需试读校正。工具不生成配音或视频。

## 许可

软件采用 [MIT](LICENSE)。原创知识内容采用 [CC BY 4.0](content/LICENSE.md)。引用材料与第三方标志遵循各自的许可。
