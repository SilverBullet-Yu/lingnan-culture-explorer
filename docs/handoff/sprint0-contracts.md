# Sprint 0｜测试稳定契约与源码特判盘点

> 2026-12-11 迁移注：测试已统一迁至 `tests/e2e/`、`tests/api/`、`tests/unit/`；本文中的 `tests/*.spec.js`、`scripts/*.test.mjs` 与 spec 数量均为 2026-12-07 快照，按当时记录保留，现行位置见[目录索引](../目录索引.md)。

生成日期：2026-12-03（当时由执行者 A 静态核对 29 个 `.spec.js`）；2026-12-07 按提交 `ff07e9f` 复核重写。当前 `tests/` 有 34 个 `.spec.js`，默认 Playwright 套件排除 `tests/evidence.spec.js`；旧英歌套件已随 `yingge/` 下线。

## 1. 稳定契约（不可随意破坏，若改必须同批同步测试）

- **导航**：`#home`、`#atlas`、`#regions`、`#topics`、`#route`、`#me`、`#culture/:id`；详情用 `#region/:id`、`#route/:id`、`#scene/:id[/task]`、`#building/:id`。手记目录仍为五个链接，当前项 `aria-current="page"`，Escape 关闭并归还焦点。
- **选站**：`.home-paper-map`、`.n-marker`、`aria-pressed`；地区索引保留 6 个 button（2 个已开放、4 个可看简介）。
- **路线页（2026-12-07 纸页统一后）**：两条路线共用 `regions-spread gz-paper`。断言用 `gz-mast`、`gz-sequence`、`[data-route-progress]`、`[data-route-pct]`、`gz-grid gz-stops`、`[data-stop-kicker]`、`gz-outcome`、`[data-route-task]`、`gz-info`、`gz-facts`、`gz-note`。旧路线页的 `.station` / `.logbar` / `.journey` / `.triphead` 已移除，`logbar` 全仓零出现。
- **场景页**：`[data-scene-status]`「已完成」、`[data-understanding]` / `aria-checked`、`[data-understanding-submit]`、`#task-card` / `#task-submit` / `#task-result`。场景详情仍使用 `journal-shell / jdesk` 外壳，不套路线页框架。
- **记录与收藏**：`[data-fav]`、`[data-note]`、`[data-remove]`、`[data-route-task]`、`[data-arch-compare-submit]` / `[data-arch-compare-status]`、`[data-route-reset]`。

## 2. 当前源码特判入口

- **分流与记录**：`src/route-links.js` 的 `architectureStops`、`replacementHash()`、`retiredRecordLabel()`；`src/main.js` 的 `render()` 按 `ROUTES` 分派，`#route/:id` 中建筑路线走 `guangzhouArchitecture()`，其余走 `route-paper.js`。
- **页面**：`home.js`（地图标记与地点手记）、`region.js`（地区页 descriptor）、`route.js`（潮汕路线 descriptor 与路线索引卡）、`guangzhou-architecture.js`（建筑路线 descriptor 与观察站）、`route-paper.js`（统一路线／地区模板）、`h5-sections.js`（路线与主题索引）、`me.js` / `field-me.js`（记录、小结与导出）、`hud.js`（常驻栏、站序与个人中心）。
- **脚本**：`scripts/check-seed-refs.mjs`（站点类型、每站一题与素材引用规则）、`scripts/guangzhou-seed.test.mjs`、`scripts/h5-sections.check.mjs`。

## 3. 历史说明

原 2026-12-03 的逐行影响清单（旧类名、旧行号与英歌测试坐标）已随纸页统一和旧英歌下线失效，不再作为修改依据；原文可从 Git 历史中的本文件旧版本追溯。
