# 岭南游纪 · 桌面回归与历史看样

## 正式页面回归

**验收范围**　从[主站构建](../../README.md#构建预览)检查电脑端。手机视口和触屏专用操作不在回归范围内。文末的独立看样检查仅适用于归档版本。

| 场景 | 核验要点 |
| --- | --- |
| 1920 × 1080、2560 × 1440 | 分别检查首页、三地入口、手记和食桌。标题、地名、返回、主操作应清晰可见，打开地点手记时两个热点保持原位。 |
| 笔记本与较矮的浏览器窗口 | 覆盖 1366 × 768、1536 × 864、1440 × 900、1280 × 720，另测 1280 × 640、1093 × 615 和 1093 × 540。重点看地图标题与图例间距、题卡滚动、照片和收藏按钮。 |
| 其他宽高比 | 覆盖 16∶10、3∶2、4∶3 和超宽屏。对照 1920 × 1200、1440 × 960、1024 × 768、2560 × 1080、3440 × 1440 下的插画裁切和按钮位置。 |
| 显示缩放 | [缩放用例](../../tests/e2e/desktop-layout.spec.js)将物理分辨率除以缩放倍数并取整，同时设置设备像素比。1366 × 768 测 125%，1080p 和 2K 测 125%、150%，4K 测 200%。检查首页、广州双热点和英歌站序。 |

除显示缩放一行外，尺寸均指浏览器内容区的逻辑像素。各页面的具体组合见对应脚本。报告中分开记录浏览器模拟与真实显示器检查。

安装依赖并确认本机有 Edge。组件单测也会启动无头浏览器。

在原型目录运行 `npm run check:seed`、`npm run test:unit`、`npm run test:api` 和 `npm run test:e2e -- --workers=2`。[浏览器配置](../../playwright.config.js)使用本机 Edge、隔离构建和内存工坊，默认内容区为 1536 × 864。默认独占前端 48137 与后端 48138，端口冲突时分别设置进程环境变量 `LINGNAN_E2E_FRONTEND_PORT`、`LINGNAN_E2E_BACKEND_PORT`。用 `npm run evidence` 单独截图。历史测试结果与环境见[执行记录](../开发进度.md#执行记录)。

| 测试 | 回归时应看到 |
| --- | --- |
| [三地入口](../../tests/e2e/three-places.spec.js)与[学习向导](../../tests/e2e/learning-ai.spec.js) | 地点手记可独立收起，展开后能从页脚打开向导。核对用户确认后才发送所选文字，点评不修改进度。结合[接口测试](../../tests/api/learning-ai.test.js)检查课程引用、配置缺失与服务异常。 |
| [音乐](../../tests/e2e/bgm.spec.js)与[桌面布局](../../tests/e2e/desktop-layout.spec.js) | 核对音乐轮播、跨页续播与录音让声。分别检查两档桌面下的题字、收藏和食桌示例。 |
| [五站手记](../../tests/e2e/station-book.spec.js) | 在电脑端能从两座建筑、三处英歌场景打开观察及题卡。 |
| [手记视口](../../tests/e2e/book-viewport.spec.js) | 地区、主题、文化圈、行程索引和个人页的纸面贴合视口，内页可滚。 |
| [跨页控件](../../tests/e2e/journey-style.spec.js) | 实景、行程、食桌和工坊沿用返回纸签，保存按钮可触达，笔记本上可开始织布。 |
| [笔记本与超宽屏](../../tests/e2e/compact-visual.spec.js) | 英歌题卡可逐项操作，建筑小结打开后聚焦输入框，两张对照图可见。完整地图保留 23 个地名且互不遮挡。单菜结算照片和图鉴入口可见。 |
| [建筑模型](../../tests/e2e/architecture-theme.spec.js)与[完整地图](../../tests/e2e/atlas-style.spec.js) | 陈家祠拆解后四处标注不重叠。桌面地图的标题、说明、地区入口与图例互不遮挡，工具栏可缩放。 |
| [地区实拍](../../tests/e2e/replaced-assets.spec.js)与[英歌配图](../../tests/e2e/yingge-photo-reuse.spec.js) | 三个文化圈使用对应地区的实拍图，民俗资料入口与图注分开。地区封面、地点手记和站内观察图按各自用途加载。 |
| [美食百科](../../tests/e2e/food-book.spec.js)与[食桌](../../tests/e2e/food-table.spec.js) | 在电脑端从详情回到原筛选、滚动位置和焦点。浏览百科不请求视频平台、不写游戏记录。老火排骨汤与客家粄区分萝卜和萝卜干。 |
| [工坊接入](../../tests/e2e/workshop.spec.js)与[工序学习](../../tests/e2e/workshop-learning.spec.js) | 从主站进入，完成织染、读卡、设计、下载、测验和重织。另测重染、保存响应丢失后的回读，以及笔记本窗口中示范的跳过和重看。 |

**工坊专项复测**可用 `npm run test:workshop` 检查题库、作品状态与存储，用 `npm run test:e2e -- workshop` 选中两份浏览器测试。默认配置授权模拟麦克风和摄像头，关闭扬声器输出。模拟视频用于验证示范及控件流程，真实手势识别、录音音质和外放听感需在电脑上另验。

[路由分派](../../src/main.js)先处理三地探索和[完整行程](../../src/pages/itinerary.js)。核对站序、续学、订正和来源返回时使用[三地入口](../../tests/e2e/three-places.spec.js)、[学习闭环](../../tests/e2e/learning-loop.spec.js)和[跨页笔记](../../tests/e2e/cross-tab-note.spec.js)。[桌面答题](../../tests/e2e/desktop-answer.spec.js)直接在英歌首站核对任务解锁、重新提交、刷新回显与完成记录。下方两个章节仅记录旧看样归档前的操作，须使用提交 `1916aae` 对应的工程。

## 建筑观察台检查

**2026-12-18｜仅用于[独立观察台（历史稿）](https://github.com/SilverBullet-Yu/lingnan-culture-explorer/blob/1916aae06441a13782f044db3536b9bd38eeee2b/design-preview/field-kit/index.html)。** 表内是复查方法，执行范围见[开发进度](../开发进度.md#建筑构件联动复核)。原线程本地脚本 `.verify-temp/parts.cjs` 检查索引高亮，运行会覆盖同名截图；不是仓库常规测试，也不能替代直接点选。下节八幕脚本不访问观察台。

| 编号 | 操作 | 预期与判错依据 |
| --- | --- | --- |
| 01 | 分别进入骑楼、正门厅。由三维切到二维，逐个选索引，再选“整体”。 | 三视图、轴测详图和联动模型可辨认。骑楼 8 组、正门厅 6 组；只高亮本组，纸条、作用、背景、出处和宽深高跟随。回到整体无上组残留。 |
| 02 | 每次从整体开始，直接点正视、右视、俯视的可见部位，再点同屏三维模型。另测空白、细构件、遮挡及拖动旋转。 | 索引、详图、纸条和三维指向同一组。仅在该组可见的投影着色；不以被遮挡处无颜色判错。空白和旋转不误选。第四格展示详图，不要求反选。 |
| 03 | 选同一组，比较完整、拆解、复位前后的三视图和参数，检查尺寸线两端与轮廓。 | 三维可分离，完整态投影及外包尺寸不漂移。骑楼用模型单位，正门厅用模型标注的米；各图独立比例，不当实测值。 |
| 04 | 分别在 1920 × 1080 与 1366 × 768 下切楼、滚动、点小构件；在隔离浏览器中给两栋写不同感想，刷新并合并导出。 | 模型不遮挡图纸和输入框，鼠标可选。选中状态不串楼，笔记分别回读、导出两份内容；存储不可用时不误报已保存。 |
| 05 | 逐条对照来源和模型；请同伴按手记找构件。 | 区分模型可见细节、建筑通史与具体建筑史实。不能由链接存在推断内容属实，不能以高亮成功替代学习效果。 |

## 四章预览检查

**2026-12-18｜覆盖说明，不是测试结果。** 从原型独立仓根目录执行以下命令；两脚本均用 Playwright 启动 Edge，默认不写截图。这里列出脚本覆盖范围，不把脚本存在视为通过。结果与未验项只看[开发进度](../开发进度.md#2026-12-18四章亲历手记)。

- **历史三章八幕**  `node design-preview/routes/experience/check.mjs` 只打开[亲历手记（历史稿）](https://github.com/SilverBullet-Yu/lingnan-culture-explorer/blob/1916aae06441a13782f044db3536b9bd38eeee2b/design-preview/routes/experience/index.html)。断言含八幕集印、错答订正、两个建筑模型对照、鼠标／键盘取景、合练中断再开始、四拍合拍、同拍同幅换位、错灶订正、手记回焦与重试保留印记。另在减少动效设置下检查九种桌面视口的布局和图片，未单独断言动效停播。记录页面异常和请求失败。未覆盖蓝染外链后的操作、四章切换、共享静音或全部失败分支。
- **独立手动三幕：** `node design-preview/workshop/check.mjs` 只打开[庭院工坊（历史稿）](https://github.com/SilverBullet-Yu/lingnan-culture-explorer/blob/1916aae06441a13782f044db3536b9bd38eeee2b/design-preview/workshop/index.html)。断言含选线织满 12 行、短拖／取消不浸染、浸染提布与氧化门槛、晾挂保留条纹、再织重置、三浸上限、减少动效时停播、电脑端无尺寸提示，以及页面异常与请求失败；不覆盖沉浸页。
- **独立沉浸织染：** [摄影／三维入口（历史稿）](https://github.com/SilverBullet-Yu/lingnan-culture-explorer/blob/1916aae06441a13782f044db3536b9bd38eeee2b/design-preview/workshop/immersive/index.html)不在上述两命令内。待独立复核两套画面、指针与方向键等价路径、布样归属、切场后的输入和绘制清理；建筑另对照带 `#viewport` 的紧凑模型与不带片段的完整控制台，现行路线脚本未断言该区分。

**下一步先补失败用例，再接场景。** 记录输入 → 应见反馈 → 不得发生的状态变化，以下均为待补验，不是已观测失败。

- **建筑／英歌：** 沿街淋雨、未进柱廊或陈家祠跳步的判定只供旧分镜对照，不是建筑观察台验收项；八幕建筑段若改版，先确认新动作与是否记印。少框一处握持或一个槌头、早／晚／漏／多敲、不同步或步幅不等，都要给各自反馈，不能被通用完成状态吞掉。
- **食桌／织染：** 食物拖偏、反向或取消，只撤回未完成工序，不上桌、不盖印；逆向引梭不添纬线；未染直达晒场只许练习，不能算个人作品。确认自织布从织机、出缸显蓝到晾晒都用同一状态。
- **外壳联调目标：** 建筑 2＋英歌 3＋食桌 3＋织染 3 幕连续可选；用户动作驱动镜头，松手未达条件、无输入和中途离开都不能自动完成或前往下一幕。中途切章、重试、开手记、反复进入不得重复记印；切幕收声、停止上一幕输入／计时／绘制，核对静音、鼠标、键盘、减少动效和不同桌面宽高比。手记迁移题可订正，不代替现场操作。

**停止条件。** 管理者未确认视觉和实施范围，停在现状与用例交接；获准后先定共享契约及各自文件所有权，再接分幕、最后由独立复核者核对。样稿目标十一枚本页印记与正式五站、四项文化成果分开验收，不推断后端已保存、正式回归或课堂试用已完成。

## 既有测试迁移说明

> **2026-12-16｜视觉迁移注，非新测试结果。** [视觉统一执行清单](../修改清单.md#视觉统一执行清单)的 VIS 编号不替换旧测试编号。只改外观也要保留可访问名称、键盘顺序、选中与禁用状态、弹层关闭回焦和减少动效。页面换布局时按用户动作与可见结果验收，不能仅凭截图判断通过或删除原行为断言。
>
> 现行入口样例见[三地六热点](../../tests/e2e/three-places.spec.js)、[广州探索](../../tests/e2e/guangzhou-explore.spec.js)与[成果及返回](../../tests/e2e/edu-06.spec.js)。食桌补看[同局结算](../../tests/unit/food/settlement.test.js)，工坊补看[作品与历史](../../tests/api/workshop-achievement.test.js)。以下 Sprint 0 数量和路径只作历史追溯。
>
> **2026-12-17｜VIS-P0-01 回归补注。** 四幕接入后的食桌单测 21/21、相关 Playwright E2E 51/51，菜谱校验覆盖 24 道菜、18 种食材，均通过；运行于隔离构建与内存工坊。独立 Verifier 未提交终审，不能以本补注代替签署。详情、证据目录及未验项见[开发进度](../开发进度.md#2026-12-17食桌四幕接入与回归)。下一批 VIS-P0-02 先看工坊稿；回归继续保留作品读写、历史达成与离场相关行为断言。

> **2026-12-13｜现行补注，不改写下方 Sprint 0 快照。** [EDU-01～06](../修改清单.md)先保护存档语义，再改题。理解与任务的数值下标不是屏幕位置；纯展示换序应保持原 ID，题意变化应区分题版。建筑只保留成功观察，不还原不存在的错答。逐题正误、回看重做已有实现，不重新搭建。
>
> 回归同时覆盖旧档刷新、首错提示与订正、键盘顺序、跨页同步、存储拒写、广州未交小结和潮汕已交但有错。正式图文套件仍在 `tests/e2e/`；不要按历史路径恢复旧互动。具体用例位置和验收输入见[任务清单](../修改清单.md)。

> 2026-12-11 迁移注：测试已统一迁至 `tests/e2e/`、`tests/api/`、`tests/unit/`；本文中的 `tests/*.spec.js`、`scripts/*.test.mjs` 与 spec 数量均为 2026-12-07 快照，按当时记录保留，现行位置见[目录索引](../目录索引.md)。

默认回归使用 `tests/e2e/` 中的现行用例，单独的取证脚本不计入。

## 1. 早期稳定契约（2026-12-07 快照）

- **导航**：`#home`、`#atlas`、`#regions`、`#topics`、`#route`、`#me`、`#culture/:id`；详情用 `#region/:id`、`#route/:id`、`#scene/:id[/task]`、`#building/:id`。手记目录仍为五个链接，当前项 `aria-current="page"`，Escape 关闭并归还焦点。
- **选站**：`.home-paper-map`、`.n-marker`、`aria-pressed`；地区索引保留 6 个 button（2 个已开放、4 个可看简介）。
- **路线页（2026-12-07 纸页统一后）**：两条路线共用 `regions-spread gz-paper`。断言用 `gz-mast`、`gz-sequence`、`[data-route-progress]`、`[data-route-pct]`、`gz-grid gz-stops`、`[data-stop-kicker]`、`gz-outcome`、`[data-route-task]`、`gz-info`、`gz-facts`、`gz-note`。旧路线页的 `.station` / `.logbar` / `.journey` / `.triphead` 已移除，`logbar` 全仓零出现。
- **场景页**：`[data-scene-status]`「已完成」、`[data-understanding]` / `aria-checked`、`[data-understanding-submit]`、`#task-card` / `#task-submit` / `#task-result`。场景详情仍使用 `journal-shell / jdesk` 外壳，不套路线页框架。
- **记录与收藏**：`[data-fav]`、`[data-note]`、`[data-remove]`、`[data-route-task]`、`[data-arch-compare-submit]` / `[data-arch-compare-status]`、`[data-route-reset]`。

## 2. 早期源码分流入口（历史路径）

- **分流与记录**：`src/route-links.js` 的 `architectureStops`、`replacementHash()`、`retiredRecordLabel()`；`src/main.js` 的 `render()` 按 `ROUTES` 分派，`#route/:id` 中建筑路线走 `guangzhouArchitecture()`，其余走 `route-paper.js`。
- **页面**：`home.js`（地图标记与地点手记）、`region.js`（地区页 descriptor）、`route.js`（潮汕路线 descriptor 与路线索引卡）、`guangzhou-architecture.js`（建筑路线 descriptor 与观察站）、`route-paper.js`（统一路线／地区模板）、`h5-sections.js`（路线与主题索引）、`me.js` / `field-me.js`（记录、小结与导出）、`hud.js`（常驻栏、站序与个人中心）。
- **脚本**：`scripts/check-seed-refs.mjs`（站点类型、每站一题与素材引用规则）、`scripts/guangzhou-seed.test.mjs`、`scripts/h5-sections.check.mjs`。

## 3. 历史说明
