# YunX · iOS 26 Liquid Glass UI 二创 Prompt

> 用法：把下面「主 Prompt」整段粘贴给 Codex / Claude Code / Cursor 等编码代理，并让它先克隆或打开 `https://github.com/CYQawa/YunX`。建议先让它只读代码、输出改造计划，确认后再逐页改。

---

## 主 Prompt（给 AI 编码代理）

你是一名资深 Android 客户端工程师兼 UI 设计师。请在开源项目 **YunX**（`https://github.com/CYQawa/YunX`，Kotlin + Jetpack Compose + Material 3，包名 `com.yunx.app`，minSdk 24 / targetSdk 34）上做一次「只换皮、不换引擎」的 UI 二创：**保留全部业务能力，重写视觉层，采用 iOS 26 Liquid Glass（液态玻璃）设计语言**。

### 一、硬性边界

1. 不改解析、登录、下载、预览、备份、更新等业务逻辑；不改 `data/`、`network/`、`download/` 下的实现。
2. 保留所有入口与流程：解析页、账号页、下载页、设置页、关于页、文件列表、图集、图片/视频/音频预览、WebView 登录、剪贴板识别、公告、更新提示。
3. 不破坏现有测试；任何阶段都必须能通过 `./gradlew assembleDebug`。
4. 项目为 **AGPL-3.0**：保留 LICENSE、版权头与仓库归属；新增文件同样以 AGPL-3.0 发布。二创版本必须开源，不得闭源分发。
5. 不使用 Apple 专有素材（SF Pro、SF Symbols、Apple 图标、官方截图）。Liquid Glass 只作为视觉语言参考，用自绘矢量或 Material Symbols 实现近似质感；不要出现 Apple 商标，也不要把 “iOS” 写进产品名。
6. 先读代码再动手：`MainScreen.kt` 目前非常大（约 10 万字符），先梳理页面与状态结构，再拆成 screen + component，禁止无脑重写整个文件。

### 二、视觉基调

关键词：光学玻璃、悬浮、折射、边缘高光、柔和景深、克制、通透、原生感。

- 不是「磨砂塑料」，也不是「赛博霓虹」。玻璃要有三层：背景色折射 → 模糊 → 表面 tint/高光。
- 深色为主，浅色同等完整；避免大面积纯黑纯白。
- 圆角大、留白足、层级少；一屏最多 3~4 个玻璃面，避免糊成一片。

#### Design Tokens（统一写到 `ui/theme/`）

颜色：

- 深色背景：`#070A12 → #0E1420 → #161E2E` 对角渐变
- 浅色背景：`#F7F9FD → #E9EEF8 → #DDE6F5`
- 背景光斑：`#4C8DFF` 18%、`#57E0CF` 12%、`#9B7CFF` 14%，半径 280~420dp，模糊 80~120dp，缓慢漂移
- 玻璃填充：深色 `White 8%~12%`；浅色 `White 55%~70%`
- 玻璃描边：上 `White 38%` → 下 `White 8%`，1dp
- 文本：深色 `#F5F7FB / #A8B0C2`；浅色 `#11151F / #5B6475`
- 主色 `#5B8CFF`，辅助 `#57E0CF`，危险 `#FF5D6C`，成功 `#4CD97B`
- 主按钮渐变 `#6EA8FF → #8B7CFF`

圆角：卡片 24dp；列表项 20dp；弹窗/底部层 32dp；按钮/输入框 999dp（胶囊）；缩略图 18dp。

间距：4 的倍数；页面左右 20dp；卡片内 16~20dp；区块间 24~28dp。

字体：系统默认字体（中文走系统 Noto/思源，不打包 SF Pro）；大标题 30sp/SemiBold，页标题 22sp/SemiBold，正文 15sp/Regular，辅助 12.5sp；行高 1.35~1.5；数字使用 tabular。

图标：Material Symbols Rounded 或自绘 1.75dp 线性图标，圆角端点。

阴影：深色 `0 12dp 40dp Black 30%`；浅色 `0 12dp 32dp #1B2A4A 12%`。玻璃主要靠描边和高光，不靠重阴影。

模糊：主玻璃 24~32dp；浮层 16~20dp；低端机 8~12dp 或关闭。

#### 玻璃组件规范

实现统一的 `GlassSurface`：

- 参数：`shape`、`tint`、`blurRadius`、`borderGradient`、`innerHighlight`、`contentPadding`。
- 真实背景模糊优先用 Haze（`dev.chrisbanes.haze`，只允许新增这一个 UI 依赖）；不能引入时，用「半透明渐变 + 细噪点 + 双层描边」降级。
- 结构：底层 tint → 背景模糊 → 顶部 1dp 高光渐变 → 外侧 1dp 描边 → 内阴影（顶部白 10%、底部黑 12%）→ 内容。
- 所有玻璃面必须 `clip(shape)`，避免内容溢出。
- API < 31 不调用 `RenderEffect`；用 `Build.VERSION` 分支，禁止崩溃。

组件清单：

`GlassTopBar`、`GlassTabBar`、`GlassButton`（primary/secondary/ghost/danger）、`GlassIconButton`、`GlassChip`、`GlassSearchField`、`GlassCard`、`GlassListItem`、`GlassSheet`、`GlassDialog`、`GlassSwitch`、`GlassSegmentedControl`、`GlassProgressRing`、`GlassProgressBar`、`GlassSnackbar`、`GlassEmptyState`。

交互态：按下 scale 0.97 + 高光增强 120ms；focus 描边提亮；禁用 38% 透明度；点击热区 ≥ 48dp。

### 三、页面改造

#### 1. 解析页（首页）

- 顶部：小 logo +「云析」+ 副标题「粘贴链接，直接下载」；右侧历史/公告玻璃图标按钮。
- 主卡片：大号玻璃输入区，支持多行粘贴、提取码自动识别、清除按钮；下方渐变主按钮「解析」，加载时按钮内嵌进度。
- 平台区：横向滚动玻璃胶囊（夸克/UC/迅雷/百度/139/123/115/光鸭/蓝奏/抖音/小红书/快手/微博/AcFun/B站/Pixiv），选中态填充主色 18%。
- 最近解析：玻璃列表，最多 5 条，左滑删除。
- 剪贴板提示：顶部悬浮玻璃条，带「粘贴并解析」和关闭。

#### 2. 解析结果 / 文件列表

- 顶部玻璃导航：返回、分享标题、更多。
- 列表项：40dp 圆角图标、名称、大小/时间、右侧下载/更多；文件夹展开用 `AnimatedVisibility`。
- 多选：顶部切换为玻璃操作条（已选 n 项 / 全选 / 下载 / 取消），底部避让安全区。
- 图集：两列瀑布流，18dp 圆角；长按进入多选，选中显示主色描边 + 勾选徽标。

#### 3. 下载页

- 顶部分段控件：全部 / 进行中 / 已完成。
- 任务卡：文件名（2 行省略）、平台徽标、进度环或细进度条、速度、剩余时间、状态；右侧暂停/继续、删除、打开。
- 分组：整文件夹/批量图片折叠卡，头部显示数量与总进度。
- 空状态：玻璃插画 +「还没有下载任务」。

#### 4. 账号页

- 平台分组卡：图标、名称、登录状态徽标（已登录/未登录/已过期）、当前账号脱敏。
- 点击弹出玻璃 BottomSheet：登录方式、切换账号、退出登录、备份。
- WebView 登录页：顶部玻璃工具栏（关闭、标题、刷新），底部安全区。

#### 5. 设置页

- 分组玻璃卡：下载（并发数、保存目录、仅 Wi-Fi）、外观（深/浅/跟随系统、强调色、玻璃强度）、存储与备份、关于。
- 开关用 iOS 风格 `GlassSwitch`；滑杆用细轨 + 玻璃拇指。
- 危险操作（清空记录/退出全部账号）用红色文字 + 二次确认玻璃弹窗。

#### 6. 预览页

- 全屏黑底，图片/视频居中；顶部/底部玻璃浮层 3 秒自动隐藏，点击切换。
- 图片：双击缩放、双指缩放、下滑关闭（跟手 + 弹簧），页码胶囊。
- 视频：底部玻璃控制条（播放/进度/倍速/全屏），手势调节亮度与音量。

#### 7. 关于页

- 玻璃卡片：版本、开源协议、GitHub、交流群、检查更新；底部「云析永远免费开源」提示。

### 四、动效

- 统一 spring：`spring(dampingRatio = 0.82f, stiffness = 380f)`。
- Tab 切换：内容淡入 + 上移 8dp；底部指示器弹簧滑动。
- 列表进入：stagger 24~32ms，位移 12dp + 淡入。
- 弹层：从底部 24dp 上滑 + 背景 dim 0.35，关闭反向。
- 进度：`animateFloatAsState` 平滑，不跳变。
- 尊重系统「移除动画」；动画时长 180~360ms，不超过 400ms。

### 五、工程与验收

- 目录建议：`ui/theme/`（tokens、type、shape）、`ui/components/glass/`、`ui/screens/parse|downloads|accounts|settings|about|preview/`。
- 设计 token 集中管理，禁止散落魔法数；颜色/圆角/模糊全部走 token。
- 全部页面 edge-to-edge，正确处理 statusBar/navigationBar/IME insets；键盘弹出时输入卡上移。
- 性能：Lazy 列表加 key；一屏玻璃面 ≤ 4；不逐帧动画 blur；低端机降级策略可配置。
- 可访问性：文本对比度 ≥ 4.5:1（玻璃上必须加 scrim 保证）；TalkBack `contentDescription`；支持字体缩放。
- 交付顺序：tokens → GlassSurface/基础组件 → 主框架/TabBar → 逐页替换 → 深色/浅色/小屏/API 24 验证。
- 每阶段可编译；最终给出改动文件清单、关键代码说明、`./gradlew assembleDebug` 结果，以及 6 张截图（解析/结果/下载/账号/设置/预览，深色+浅色各一组）。
- 验收：所有原功能可用；无崩溃；无网络/下载逻辑改动；视觉统一；不出现 Apple 素材。

### 六、禁止事项

- 禁止把玻璃做成「整屏高斯模糊 + 低透明度」的廉价感。
- 禁止为了好看删功能、藏入口、改业务流程。
- 禁止引入与 UI 无关的新框架。
- 禁止照搬 Apple 截图、图标、字体。
- 禁止闭源分发（AGPL-3.0）。

---

## 可选：图像生成 Prompt（做 UI 概念图 / 风格板）

```text
Mobile app UI design board, four Android screens for a cloud-drive and video link parser app named "YunX", iOS 26 Liquid Glass design language, dark mode. Screens: (1) link paste home with a large translucent glass input card, gradient parse button, horizontal platform pills; (2) file list with glass rows and folder cards; (3) download manager with circular progress rings and a floating glass tab bar; (4) account page with platform login cards. Deep navy-to-charcoal gradient background with soft cyan, blue and violet light blooms. Frosted translucent panels, 24-32dp rounded corners, 1px specular top edge highlight, subtle inner shadow, layered depth, crisp white typography, restrained accent colors #5B8CFF and #57E0CF. Floating pill-shaped bottom tab bar with a sliding glass indicator. Realistic mobile UI render, high fidelity, clean spacing, no Apple logos, no SF Symbols, no text artifacts, 9:16 per screen, presented as a 2x2 board with generous margins.
```

---

## 使用提醒

- 先让代理输出「页面清单 + 组件清单 + 改造顺序」，确认后再让它改代码，避免它一上来重写 `MainScreen.kt`。
- 要求它每个阶段提交可编译结果，不要一次性交付全部页面。
- YunX 使用 AGPL-3.0：二创后如果对外分发（包括上架、提供 APK 下载），需要同样以 AGPL-3.0 开源，并保留原作者署名与协议文本。
- Liquid Glass 是设计语言层面的参考；不要使用 Apple 的字体、图标、截图或商标素材。
