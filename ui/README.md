# 岭南游纪 UI 组件库

这是田野手记主题的原生 DOM 组件库。它由 [设计规范](../DESIGN.md) 约束，由 [开发预览](../design-preview/ui-library/index.html) 直接调用。不依赖框架、不运行路由、不读写学习数据；不是现有页面的替代实现，也不包含独立学习页和英歌主题。

2026-12-22 核对了 [8 个组件导出](components.js)和[组件测试](../tests/unit/ui-library.test.mjs)。测试随 `npm run test:unit` 运行，最新结果见[开发进度](../docs/开发进度.md#执行记录)。

## 新版视觉的组件对照

正式应用的纸签样式见[共用控件](../public/assets/journey.css)，图录和完整地图见[图录布局](../src/styles/handbook-menu.css)，建筑与英歌共用[五站手记](../src/styles/station-book.css)。核对实际操作时使用[跨页控件用例](../tests/e2e/journey-style.spec.js)，下面的组件仅供独立预览。

2026-12-16｜以下是[跨模块视觉基准](../DESIGN.md#跨模块视觉基准)在组件层的对照，供各批看样时检查。**不是新增导出，也不表示正式页面已经换用组件库。** 不为此次同步改预览或接口。

| 画面中要看什么 | 可参考的现有组件 | 看样与复查要点 |
| --- | --- | --- |
| 地点纸签、左上返回、主要操作 | `action` | 米白纸签、文字与线描图标共同表达动作。分清跳转与原地操作，悬停不移位，焦点和禁用可辨。 |
| 手记、点菜单、工序说明 | `folio`、`disclosure` | 题字只作标题，关键说明可读可收起。操作区不被说明遮住，收起恢复焦点。 |
| 英歌和建筑的观察依据 | `photo` | 不裁掉任务依赖的细节。图注、替代文字、原始出处和许可提示都保留。 |
| 作答与作品同步 | `choiceGroup`、`feedback` | 首错、再错、订正与保存失败有文字差异；结果可播报，不能仅换朱红或墨绿。 |
| 旅行印记、笔记与成果 | `progress`、`noteField` | 五站和四项体验分别标明分母，计时与得分仍用明确数字。手记保留草稿，不画虚假完成态。 |

工坊的靛蓝工序、食桌的器皿和建筑的模型操作保持专用表现。复用状态规则不等于给三者套同一张卡片。对照[批次和验收](../docs/修改清单.md#视觉统一执行清单)时，分别记录已有组件可用之处和界面差距。

对照正式界面时，[图录](../src/pages/directory.js)负责地区、主题、路线三类标签，[两地行程](../src/pages/itinerary.js)负责选站。工坊的[工序阅读与测验](../public/workshop/learning.js)和[美食百科](../src/food/book.js)分别管理内容、翻页和返回。组件预览不连接这些页面的状态。

## 教育精修中的复用边界｜2026-12-13

[教育精修](../docs/修改清单.md)优先沿用正式页已有控件；以下是选用原则，不要求迁移业务页，也不增加组件 API。

| 组件 | 在学习任务里怎么用 | 不由组件决定 |
| --- | --- | --- |
| `choiceGroup`、`feedback` | 以稳定 ID 表示选择，按可见顺序导航；首次提示看哪里，再错说明理由 | 题版、正误、重试次数和旧档解释 |
| `progress` | 写明分母是站点还是已交任务，保留文字 | 掌握程度、路线完成和作品质量 |
| `noteField`、`disclosure` | 用可见标签给表达支架，自检可展开；失败后保留草稿 | 内容是否正确、自动代答或打分 |
| `photo` | 供判断的细节必须完整可见，入口裁切图不能替代观察图 | 授权结论和照片未呈现的事实 |

## 查看与验证

在原型根目录执行 `npm run dev`，打开 `http://localhost:5173/design-preview/ui-library/`（如 Vite 另选端口，以终端为准）。仅预览组件不需启动后端，不要双击 HTML。本预览不在 `public/` 或 Vite 生产入口中，不进入 `dist/` 和课堂包。

有本机 Edge 时可运行 `node --test tests/unit/ui-library.test.mjs`。测试自行启动并关闭独立 Vite 服务，不复用现成的端口，不要求后台运行主站。

## 组件登记

| 组件 | 用法与状态 | 正式页面参考 |
| --- | --- | --- |
| `action` | `{label, href?, variant?, disabled?}` → 链接或按钮；primary／secondary／text，悬停、键盘焦点、原生禁用 | `.regions-entry`、`.regions-paper-button`、手记内文本入口 |
| `choiceGroup` | `{label, items, selected?, controls?, onChange?}` → 单选按钮组；条目含 `id, mark, title, description`；选择后回调 ID、不移动焦点 | `.field-row` |
| `folio` | `{title, kicker?, meta?, level?}` → 纸页容器；通过 `append` 加内容，按页面层级指定标题（默认 h3、采用 36px 索引纸页标题） | `.field-section .regions-folio` |
| `photo` | `{src, alt, caption?, contain?}` → 图文；默认封面裁切，`contain` 用于不裁证据的观察图。业务照片应提供出处或授权说明 | `.regions-photo` |
| `disclosure` | `{label}` → `{node, content}`；用原生 details 切换，Escape 收起并归还焦点 | 地区观察说明、手记章节折叠 |
| `feedback` | `{title?, message?, tone?, label?, urgent?}` → 反馈块；info／success／warning／error，文案必须可区分；动态更新传 `label` 生成 status，紧急时才传 `urgent` | `.result`、笔记和任务原位反馈 |
| `progress` | `{label, value, max}` → 带可读数字的原生 progress；调用方提供真实值，组件不计分 | 文化路线进度 |
| `noteField` | `{label, placeholder?, value?}` → `{node, input}`；带可见标签、保留输入状态，保存和异常处理由业务负责 | `.note-area` |

地图、手记目录、业务弹层、课程计分和保存流程不在首版重写名单内。手记目录已由 [directory.js](../src/pages/directory.js) 和 [handbook-menu.css](../src/styles/handbook-menu.css) 供正式页面共用；不要为目录再造一套。

## 接入示例

以下路径假定调用模块在 `src/` 下。给组件所在容器加 `ln-ui`，不要将样式作用域扩至整个页面。动态反馈先将空状态节点挂入 DOM，再更新文字。

```js
import '../ui/components.css';
import { action, feedback, noteField } from '../ui/components.js';

const root = document.querySelector('#component-area');
root.classList.add('ln-ui');
const note = noteField({ label: '观察笔记', placeholder: '写下你看到的证据' });
const check = action({ label: '检查笔记', variant: 'secondary' });
const result = feedback({ label: '笔记检查反馈' });
check.addEventListener('click', () => {
  result.dataset.tone = note.input.value.trim() ? 'success' : 'warning';
  result.textContent = note.input.value.trim() ? '已有观察记录。' : '请先写下一处证据。';
});
root.append(note.node, check, result);
```

维护顺序：对照正式源码与浏览器 → 更新规范及组件 → 更新预览及用例。组件库与既有页面不自动同步；请不要从预览页复制标记或者把示例数据接到正式页面。跨页面组的主题变更先确认，不直接扩展本库的样式变量。
