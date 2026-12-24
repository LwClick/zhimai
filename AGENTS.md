# 知脉 · 协作约定

## 开始一轮工作

1. 先读 [当前进度](docs/STATUS.md)，再看 `git status -sb` 和 `git log -3 --oneline`。以用户本轮要求和实际工作区为准，保留已有改动。
2. 采集、核实、导入或编辑知脉内容时，先读 [知脉 Skill](.agents/skills/zhimai/SKILL.md) 和 [写作与投稿规范](CONTRIBUTING.md)，对照同专题的一份笔记和 YAML。改功能时参考 [运行说明](README.md) 和相关测试。只读本轮需要的材料。
3. 用户只说「继续」时，以进度页的下一项为起点。建议中的选题不代表已完成，也不构成发布授权。

## 长期约定

- 一个人也能维护。Astro 静态输出，TypeScript、React、Tailwind CSS。日常阅读和自测不依赖后端、账号或模型密钥。
- 正文在 `content/notes/`，阅读顺序和入口在 `content/topics/`。改标题、文案和排版时保留专题与笔记 ID，避免旧链接和学习记录失效。
- 文字用自然、具体的简体中文。保留原始出处，核对人物、时间和原文。自拟练习注明性质。不要把模型生成的推断、未核实的草稿或私有材料写入公开仓库。
- 沿用米白底、系统无衬线字体和专题配色。阅读字号由 `src/styles/global.css` 统一控制。新增阅读内容跟随字号选择，注意窄屏、表格、长标题和键盘操作。不要把本机字体文件打包进站点。
- 个人工作区独立于 Git。只处理用户指定的个人资料。构建、测试和部署不能依赖或扫描个人目录。代码用 MIT，原创内容用 CC BY 4.0，外部材料单独核对授权。
- 客户端与构建时严格分层。被 React 组件（`src/components/*.tsx`）引用的模块，禁止运行时导入 `src/lib/library.ts`、`node:*`、`yaml`、`zod` 或 `markdown-it`；共享纯工具放独立无依赖模块，如 `src/lib/date.ts`、`src/lib/progress.ts`。构建保持 0 warnings。
- CSS 作用域与双端验证。`src/styles/global.css` 禁止裸状态类（如 `.active:after`），须限定组件容器作用域。界面与样式改动须在桌面（1440px）与窄屏（390px，含特大字号）下检查弹窗、宽表、长目录与图表。
- 外链核验与回归测试同步。新增或改动外部来源必须打开页面核对标题与正文，拦截反爬校验页、空壳页或把解读文章误标为法规全文。新增或扩充公开专题时，在 `tests/search.test.ts` 补齐分节出处与高频问法测试。
- 多模型并行 Worktree 协作边界。派活前划分零交集文件边界：代码/样式、扩充已有专题、新专题独立笔记分开。`src/lib/covers.ts`、新建专题 YAML、`docs/STATUS.md`、`README.md` 等公共收口文件由主控在合入验收阶段统一处理。合入前逐行审 Diff 并重跑全套检查。

## 常用入口

| 工作 | 从这里看 |
| --- | --- |
| 内容解析、日期、引用和段落校验 | `src/lib/library.ts`、`tests/library.test.ts` |
| 书架、搜索、专题目录 | `src/lib/data.ts`、`src/components/` |
| 阅读页、字号和样式 | `src/pages/read/[topic]/[id].astro`、`src/components/ReadingSize.astro`、`src/styles/global.css` |
| 阅读进度、自测 | `src/lib/progress.ts`、`src/components/Recall.tsx`、`tests/progress.test.ts` |
| 草稿、试检和视频提纲 | `scripts/draft.ts`、`scripts/review.ts`、`scripts/outline.ts`、`tests/tools.test.ts` |

## 收尾与交接

- 使用 Node.js 24.16+ 和 npm。首次安装或锁文件变化时运行 `npm ci`。代码或内容改动后运行 `npm run check && npm test && SITE_BASE=/zhimai npm run build`、`git diff --check`。
- 阅读页改动至少验证窄屏和桌面、字号切换、跨专题往返与自测。发布前检查暂存清单，排除个人路径、密钥、原件和生成目录。推送 main 会触发 GitHub Pages，发布后核对 Actions 和受影响的在线页。
- 当交付范围、下一步或阻塞发生变化时，更新 [当前进度](docs/STATUS.md)。保留「已完成、下一步、待核实」三部分，写到下一位能动手即可。具体提交查 Git，避免在文档里抄完整对话。
- 稳定的项目约定改本文件，写作与字段规则改 CONTRIBUTING.md，运行和命令改 README.md。临时讨论和个人安排不要写进公共规范。
