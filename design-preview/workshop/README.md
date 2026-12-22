# 墩头蓝工坊三幕交互稿

核对正式版时从[主应用](../../README.md#快速开始)进入河源，检查[工坊页面](../../public/workshop/)和[作品接口](../../backend/workshop/)。本目录两份样稿的检查范围见[独立看样契约](../../docs/handoff/sprint0-contracts.md#四章预览检查)。

要核对摄像头示范、四阶段知识卡和文创测验，请进入「河源 → 非遗技艺」。正式版的[操作与验收说明](../../docs/墩头蓝染坊并入清单.md)区分了作品保存、知识盲盒与本页测验。下方三幕仅用于手动操作看样。

用桌面浏览器直接打开本目录的 `index.html`，无需启动服务。这是手动三幕稿。另有[摄影／三维沉浸稿](immersive/index.html)，[亲历手记](../routes/experience/index.html)中的「蓝染 ↗」打开的是后者。两个版本分别检查，均不替换[正式工坊](../../public/workshop/index.html)。

1. 选原棉白或靛蓝线，点织机或“织入一行”。可中途换色，织满 12 行进入染坊。
2. 把布往下拖进缸，稍等片刻再向上提起，观察青绿变蓝。可复染，最多三次。
3. 在晒场把同一块布向上拖到竹竿上。挂好后可再织一块。

手记中的按钮也能完成相同操作。拖动途中按 Esc 取消。系统开启减少动态效果时，仍保留浸染和氧化的等待时间。

背景和布料分别使用项目内的 `public/assets/explore/hy.webp` 与 `public/workshop/assets/cloth-grain.jpg`。本稿仅用于体验单块布的手动织染，布纹与进度只存在当前页面，刷新即重置。未接入正式存档、摄像头或后续创作。

在项目根目录运行 `node design-preview/workshop/check.mjs` 可检查三幕交互。加 `--screenshots` 可更新 `hand-01.png` 至 `hand-03.png`。旧版动效截图仅供历史对照。
