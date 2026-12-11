# 岭南游纪 UI 组件库

这是田野手记主题的原生 DOM 组件库。它由 [设计规范](../DESIGN.md) 约束，由 [开发预览](../design-preview/ui-library/index.html) 直接调用。不依赖框架、不运行路由、不读写学习数据；不是现有页面的替代实现，也不包含独立学习页和英歌主题。

最后核对：2026-12-11（工作区结构整理）；`ui/components.js` 的 8 个导出与本文件登记一致，`tests/unit/ui-library.test.mjs` 随 `npm run test:unit` 运行（单元测试当前 70/70 通过）。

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
