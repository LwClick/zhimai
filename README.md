# 知脉 · ZhiMai

[在线阅读](https://lwclick.github.io/zhimai/) · [添加笔记与专题](CONTRIBUTING.md) · [当前进度](docs/STATUS.md) · [协作约定](AGENTS.md)

同一份 Markdown 笔记可以有几种读法。按年份读中共一大到二十大，或只看每次党章修订改了哪些条文。两个专题共用原文，各自保留自测题和学习记录。

![知脉专题插图，湖上的船与远山](public/lake.webp)

## 从哪里开始

| 专题 | 适合带着什么问题读 |
| --- | --- |
| [党的基础知识](https://lwclick.github.io/zhimai/read/basics/basics-start/) | 根本宗旨、初心使命、最高理想和阶段目标有什么区别？ |
| [党的指导思想](https://lwclick.github.io/zhimai/read/theory/theory-guide/) | 六项行动指南怎样读？理论写进党章和列入行动指南是同一年吗？ |
| [中国共产党百年历程](https://lwclick.github.io/zhimai/read/history/history-early/) | 四个历史时期怎样衔接？三份历史决议各回顾哪些年份？ |
| [中国共产党人精神谱系](https://lwclick.github.io/zhimai/read/spirits/spirits-found/) | 对照首批名单和历史背景，选读十四项，附四十六项资料索引。 |
| [从一大到二十大](https://lwclick.github.io/zhimai/read/congress/cpc-01/) | 2035 年和本世纪中叶分别对应什么目标？ |
| [党章的演变](https://lwclick.github.io/zhimai/read/charter/cpc-02/) | 科学发展观写入党章和列入行动指南分别是哪一年？ |
| [党的组织体系](https://lwclick.github.io/zhimai/read/organization/org-overview/) | 全国代表大会选举哪些机构？党组和基层党委怎样产生？ |
| [历届中央组织机构沿革](https://lwclick.github.io/zhimai/read/central-history/central-1921/) | 中央局在不同时期指什么？中央书记处成员的产生办法怎样调整？ |
| [重要历史会议](https://lwclick.github.io/zhimai/read/meetings/meeting-august/) | 遵义会议与扎西会议分别处理了哪一步？[十二届至二十届三中全会](https://lwclick.github.io/zhimai/read/meetings/meeting-1984/)分别审议了哪些文件？[四中全会的规划建议](https://lwclick.github.io/zhimai/read/meetings/meeting-2025/)与[五中全会的决定](https://lwclick.github.io/zhimai/read/meetings/meeting-2026/)如何查阅？ |
| [公务员与国家机构](https://lwclick.github.io/zhimai/read/government/civil-ranks/) | 职级、录用、考核和退休怎么规定？宪法修正、立法位阶、四本预算、行政/事业编边界和国务院部委怎样查阅？ |
| [中国古代五大制度演变](https://lwclick.github.io/zhimai/read/ancient-institutions/inst-central-gov/) | 三公九卿怎样演变为军机处？分封郡县到行省督抚、科举制、两税法到摊丁入亩和古代兵制怎样变化？ |
| [项目范围管理](https://lwclick.github.io/zhimai/read/scope/scope-boundary/) | 用一次灰度升级，练习区分范围、交付和验收。自拟练习，非官方考题。 |
| [万维网的诞生](https://lwclick.github.io/zhimai/read/web/web-proposal/) | 第一款浏览器能写网页吗？ |

项目范围管理案例配有[暂停与回滚对比](https://lwclick.github.io/zhimai/read/scope/scope-boundary/)、[项目组分工图](https://lwclick.github.io/zhimai/read/scope/scope-breakdown/)和[验收人物关系图](https://lwclick.github.io/zhimai/read/scope/scope-check/)。图表随正文字号调整，窄屏改为纵向阅读。写法见[配图说明](CONTRIBUTING.md#给一篇笔记配图)。

书架可以按党史与党建、政治制度、中国历史、软考高项、科技史筛选，并在 URL 中同步当前分类。专题数和独立笔记数随筛选变化，精选区仍可切换全站专题。

手机上，超过六节的专题会收起目录，点「目录」可展开跳转。长目录会自动定位到当前节。阅读页右上角可以切换小号、标准、大号和特大四档字号，选择保存在当前浏览器中。

按 ⌘ K 或 Ctrl K 打开知识速查，可搜正文、章节、标题、摘要、专题、分类和年份。试试“十个明确”“党的宗旨”“公务员职级”或“三省六部”。可用方向键上下选择，回车打开当前结果，正文命中会定位到高亮段落。一大至二十大也可输入数字或全称，如“18大”“中国共产党第十八次全国代表大会”。也可试试“3会1课”“6大纪律”“党的二十大”。

党史与党建、政治制度、中国历史专题的每个二级标题下都有「本节出处」，在正文末尾展开即可查阅。搜索命中正文时，结果中也能查看本节资料。党章摘读沿用大会笔记中对应一节的出处。「笔记出处」列出整篇资料，包含其他章节和延伸阅读。

首次打开搜索才加载静态索引。每个专题入口只检索该页展示的文字，党章摘读不带入大会全文。常用别名在 [搜索逻辑](src/lib/search.ts) 中维护，按完整查询词匹配。搜索词在浏览器内处理。

阅读完一节，先回想，再展开答案。标成「待复习」的内容会出现在「我的学习」。记录按专题和笔记保存在当前浏览器，支持导出和导入 JSON 备份与合并。修改文字不会清空进度，换设备或清理站点存储后可导入恢复。

## 本地运行

使用 Node.js 24.16 或更高版本和 npm。站点基于 Astro、React 和 Tailwind CSS，内容在构建时解析，不需要数据库或模型密钥。

```sh
npm ci
npm run dev
```

提交前运行 `npm run check`、`npm test`、`npm run build`。用 `npm run preview` 查看静态构建。GitHub Actions 在主分支推送时按仓库名设置 SITE_BASE，发布 dist 目录。自行部署时请相应调整站点域名和仓库链接。

## 用知脉 Skill 整理内容

项目内的 [知脉 Skill](.agents/skills/zhimai/SKILL.md) 约定了资料采集、逐项核实、查重、编排和交付流程。Codex 可用 `$zhimai`，Claude Code 的项目入口 `.claude/skills/zhimai` 链接到同一目录。若助手未识别入口，可让它直接阅读该文件和[工作示例](.agents/skills/zhimai/references/workflow.md)。不使用 AI 也能运行下方命令。

> 用 $zhimai 检查万维网专题中 CERN 开放软件的日期。列出原始出处、现有笔记和有待确认的内容，只审阅，不改文件。

> 用 $zhimai 把我指定的 Markdown 整理为仓库外的待审稿。保留原件，给出可复用的笔记和一道自测，不发布。

## 个人知识库与软考高项

个人笔记和待审草稿分别保存在仓库外的 `~/ZhiMai/private/` 和 `~/ZhiMai/drafts/`。可用 `ZHIMAI_HOME` 指定其他仓库外目录。只有本地命令会用到它，公开书架、搜索、提纲和构建都不需要个人目录。

第一次整理高项，可以新建一份模板，或把指定的普通 Markdown、已有草稿复制到笔记本。以下命令彼此独立，导入前将 `NOTE_FILE` 设为选定文件的路径。

```sh
npm run --silent personal -- new gaoxiang scope-check
npm run --silent personal -- import gaoxiang scope-reading "$NOTE_FILE"
npm run --silent personal -- list gaoxiang
npm run --silent personal -- search gaoxiang "范围"
```

- 笔记本和短名用小写英文、数字和连字符。第一条命令默认创建 `~/ZhiMai/private/gaoxiang/scope-check.private.md`。用本地编辑器修改标题，填写书名、版次、章、节、页码，分开记录教材摘录、个人理解和自拟练习。
- 导入保留原件和已有文件头，加入 `private: true`。同名不覆盖。保留后缀和私有标记。目录与搜索只读指定笔记本顶层的个人笔记，临时在内存中匹配文件头和正文，输出标题和文件名。搜索词可能留在终端历史中。
- 个人笔记是本机明文文件。请自行选择可信的存储和备份位置。工具不联网、不生成公开搜索索引，也不会同步到站点。批量制稿跳过个人笔记目录和私有后缀。
- 准备投稿时，在仓库外另写可公开的草稿，核对授权、出处和隐私后再试检。不要直接去掉个人笔记标记投稿。Git 默认忽略私有后缀，公开笔记校验拒绝私有字段。启动和构建时还会检查公开目录中的链接、私有文件和未登记的静态资源。新增公开插图时须在 [封面清单](src/lib/covers.ts) 中登记 WebP 文件的短名。

## 从个人笔记到公开内容

将一份无 YAML 文件头的 Markdown 复制成待审草稿，原件保留。相同短名与内容不会覆盖之前的编辑，内容改变会产生另一份草稿。可用环境变量 ZHIMAI_HOME 指定仓库外的个人目录，默认使用主目录下的 ZhiMai。

```sh
npm run draft -- "$HOME/ZhiMai/notes/example.md" example
```

脚本只读指定文件，不会自动上传或发布。检查 `~/ZhiMai/drafts/` 中的草稿，补上摘要和出处，移除私人资料，再按[贡献说明](CONTRIBUTING.md)加入公开仓库。不要把未获授权的教材、内部文档和 AI 生成的未核实资料放进 Git。

### 批量预览与增量导入

把示例路径换成自己选定的目录或文件，可同时传多个。先检查预览中的来源、目标和状态。第二条命令会重新读取输入，按当时的内容写入。

```sh
npm run --silent draft -- --batch "$HOME/ZhiMai/notes"
npm run --silent draft -- --batch "$HOME/ZhiMai/notes" --write
```

默认只输出 JSON，不创建目录。递归读取指定目录中的 UTF-8 Markdown（`.md`，不区分大小写），略过隐藏项、符号链接和草稿目录。重叠路径只处理一次。输出含本机路径，请留在本地。草稿目录为 `$ZHIMAI_HOME/drafts`，须放在 Git 仓库外。

| 状态 | 加上 `--write` 后的行为 |
| --- | --- |
| `new` | 为新来源生成草稿。同名文件按实际路径区分，中文文件名也可用。 |
| `update` | 同一路径的正文有变化，沿用 ID 另存一版，保留旧稿和手工编辑。 |
| `unchanged` | 同一版本已存在，保持原样。 |
| `duplicate` | 其他来源已导入相同正文，或本批次已有相同正文。返回对应目标，不再生成。 |
| `skipped`、`conflict` | 空稿、已有 YAML 文件头、读取失败或目标被非普通文件占用。其余有效稿仍会处理，命令以非零状态退出。 |

批量 ID 包含实际绝对路径的摘要。移动、改名或换电脑后，来源 ID 会变化。查重使用草稿文件名中的原正文摘要，忽略 UTF-8 BOM，保留换行和空格差异。请保留生成的文件名。工具不合并改稿、不删除旧版，也不判断语义是否重复。与公开笔记比对请在补齐文件头后使用下方试检命令。

## 只读检查草稿

在仓库根目录执行。第一个命令用公开笔记演示，第二个命令的参数换成已经补齐文件头的草稿路径。

```sh
npm run --silent review -- content/notes/cpc-02.md
npm run --silent review -- "$DRAFT_FILE"
```

检查只读取指定文件和公开内容，不联网、不写入。结果中的 `matches` 列出 ID、标题、正文或来源网址相同的笔记。共用来源不等于内容重复。遇到同 ID 时会在内存中试改，检查其他专题引用的段落是否仍然存在。上例的 `usedBy` 包含 `congress` 和 `charter`。新稿未接入专题时列表为空。命令通过只说明结构和已有引用有效，史实、版权和隐私仍需逐项核实。

## 导出视频提纲

```sh
npm run --silent outline -- congress
```

替换为 `basics`、`theory`、`history`、`spirits`、`charter`、`organization`、`central-history`、`meetings`、`government`、`scope` 或 `web` 可以导出其他专题。输出 JSON 包含笔记 ID、内容版本、摘要口播、问题和出处。每节暂分配 15 秒，实际时长需试读校正。工具不生成配音或视频。

## 许可

软件采用 [MIT](LICENSE)。原创知识内容采用 [CC BY 4.0](content/LICENSE.md)。引用材料与第三方标志遵循各自的许可。
