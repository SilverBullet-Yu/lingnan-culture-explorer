# Sprint 0｜测试稳定契约与源码特判盘点

生成日期：2026-12-03（由执行者 A 静态核对全部 29 个 `.spec.js` 产出）

## 1. 稳定契约（不可随意破坏，若改必须同批同步测试）
- **导航**：`#home/#regions/#topics/#route/#me`；详情用 `#region/:id`、`#route/:id`、`#scene/:id[/task]`。`navigation「手记目录」` 五链接、`aria-current=page`、Esc 归还焦点（`directory-unified:3-4`、`detail-navigation:19-32`、`desktop-scene-flow:28-32`）。
- **选站**：`.home-paper-map`、`.n-marker`、`aria-pressed`；`group「地区索引」` 下 6 个 button（2「已开放」/ 4「可看简介」，`home-notebook:16-26`、`e2e:110-115`）。
- **学习**：`[data-scene-status]`「已完成」、`[data-understanding]`/`aria-checked`、`[data-understanding-submit]`、`#task-card/#task-submit/#task-result`；路线 `.station/.logbar`、`[data-route-task]`、收藏/笔记 `[data-fav]/[data-note]`（`journal-scenes:55-93`、`desktop-scene-flow:14-25`、`journal-routes:76-119`）。

## 2. 分阶段计划影响清单
- **Sprint 1（首页唯一漏斗 + 潮汕纸页方向卡）**：
  - 首页跳转：`home-notebook:9,44`、`home-paper:56`、`map-entry:69`。
  - 潮汕纸页：`detail-navigation:11,41`、`e2e:107`、`embed-yingge:25`、`replaced-assets:39`。
  - 若地区索引同步改跳转：`regions-journal:18`。
- **Sprint 2（3D 路线入库 + store 泛化）**：
  - `journal-routes:30,150`（列表行数/卡数）、`field-spread:2`（文化路线田野手记顺序）。
  - 校验脚本：`scripts/check-seed-refs.mjs:198-218`（当前要求每站恰好 1 题，需按站点类型区分）。
- **Sprint 3（两地重组 3 站混合路线 + 退役 `scene-gz-street`）**：
  - 核心影响：`e2e:123,173,185,195,386`、`desktop-progress:42,58,71,89,102,111`、`journal-routes:30,76,92,110,122,160`、`journal-scenes:22,75,116`。
  - 联动检查：`journal-indexes:4,19,25`、`journal-shell:3`、`compact-journal-navigation:31`、`desktop-scene-flow:28,39`、`main-visual:36`、`guangzhou-culture-refresh:4`、`replaced-assets:14`、`e2e-3d:228`、`evidence:20`。

## 3. 源码硬编码特判位置
- **分流与记录**：`src/route-links.js:2-5,16,20-21`；`src/main.js:28,180,206,224,227,243,245,374,378,432`。
- **页面**：`home.js:5,8-9,43-54`、`region.js:23`、`regions.js:8-12,32-34`、`h5-sections.js:12,20-32`、`guangzhou-architecture.js:21,46-47,54,68,84`、`me.js:100,117-118`、`route.js:17,86`、`scene.js:68,213`、`topics.js:26`、`field-me.js:16`。
- **脚本**：`scripts/check-seed-refs.mjs:77,130,198-218,250`、`scripts/guangzhou-seed.test.mjs`。
