# 地图外部接入试点（map-spike）

> **历史验证脚本说明（2026-11 审计）**：本目录是三维地图技术选型的历史验证记录；其中 probe/shoot 脚本引用的场景/路线 id 已随主应用内容收敛变更，脚本不能直接重跑，仅作归档参考。

2026-10-31 用户决策「地图从完全自绘改为外部接入 + 样式调整」后，对 A 路线两个子方案做的并排试点。背景：项目阶段2 初始版本本就是「本地引入 ECharts + CSS 倾斜」模式（见 `作业/归档/MVP分析/技术方案总结.md`），现行 658 行自绘（真挤出）是后来为 2.5D 观感换掉的；本试点回答「换回去各长什么样、贵多少」。

| 文件 | 内容 |
| --- | --- |
| （A 路线试点页已移除） | A1（ECharts 2D + CSS 倾斜）与 A2+（echarts-gl geo3D 真挤出 + DOM 贴纸层）两版试点页依赖 `npm install --no-save` 临时安装的 echarts/echarts-gl，当前环境已无法运行；2026-12-07 移除 `spike-a1.html`、`spike-a2.html` 及配套脚本 `shoot.mjs`、`check-labels.mjs`、`probe-events.mjs`，技术结论与截图证据保留。 |
| `shot-a1.png` / `shot-a2.png` / `shot-a2-rotated.png` / `shot-a2-dragged.png` | 试点截图（1280×860；rotated=alpha 28/beta 55 验证贴纸跟随，dragged=模拟拖拽后） |

## 怎么跑

```bash
cd 原型
python -m http.server 8899          # 任意静态服务器均可
node map-spike/shoot-b1.mjs         # 或浏览器直接开 http://localhost:8899/map-spike/spike-b1.html
```

B1 试点页按 `../` 相对路径取 `node_modules/` 的 three 与 `src/data/geo.topo.json`。A 路线试点页原依赖以 `npm install --no-save` 临时安装的 echarts/echarts-gl（从未进入 `package.json`），包被 npm 剪枝后即不可运行，故已于 2026-12-07 连同配套脚本移除。

## 实测数据与结论要点

- 体积（gzip -9 实测）：`echarts.min.js` 完整 UMD 368KB；`echarts-gl.min.js` 175KB。A1 按需引入（echarts/core）约 +120–150KB gz，且可删当时 48KB gz 的首屏预计算（`map-default.json`）部分抵消；A2+ 约 +500KB gz（按当时主包 79KB gz 计约 6 倍）。**2026-12-07 现行口径**：主入口 334.2 kB raw / 110.5 kB gz，three 独立 chunk 823.0 kB raw / 223.6 kB gz，地图几何 chunk 93.8 kB raw / 32.2 kB gz。
- 观感：A1 = 平面着色图 + 固定倾角，贴纸完整保留但无侧壁/底座；**A2+ = 真挤出 + 自由视角 + JPG 贴纸全保留（相机投影验证通过：默认视角落位正确，程序化旋转与模拟拖拽下贴纸实时跟随、保持直立），最接近现行观感**。
- A2+ 关键实现：echarts-gl 内部相机 API 可用——`chart.getModel().getComponent('geo3D',0).coordinateSystem` 提供 `dataToPoint([lon,lat,h])` 与 `.camera.viewMatrix/projectionMatrix`（列主序 4×4，clip→NDC→屏幕含 y 翻转）；用 rAF 循环比对矩阵签名更新 DOM（9 张贴纸开销可忽略）。**内部 API 无稳定性承诺，正式迁移必须锁版本**。
- 两方案共同代价：canvas 渲染没有逐地区 DOM 节点——现行 SVG 地图的每地区 `aria-label`/键盘焦点退化（R-08 相关），等价入口由地区/主题索引页承担；e2e 里依赖 SVG path / `data-adcode` 的断言需改写。
- 授权口径不变：两方案用的仍是本地 DataV 来路数据，§6-12 现状原样保留（外部渲染引擎 ≠ 数据合规）。

---

## B1（2026-11-04）：Three.js WebGPURenderer 立体地图 —— 阶段 0 验证

按「整站做成可穿行地图」的实验方案做阶段 0 验证：独立页跑通 Three.js 真挤出广东地图，**不动现有页面**。

| 文件 | 内容 |
| --- | --- |
| `spike-b1.html` | **B1**：Three.js r187 `WebGPURenderer` 真挤出 + 沙盘托盘 + 小岛平铺 + 远海岛礁剔除；DOM 城市名/贴纸层随相机投影；自写相机控制（左键平移、中/右键旋转、滚轮缩放，俯仰 28°—90°）；原生 `Raycaster` 拾取直接命中挤出体 |
| `shoot-b1.mjs` | Playwright（msedge headless + swiftshader）截图：默认俯视 / 悬停出贴纸卡 / 倾斜立体 / 拉近俯视，并打印后端与控制台错误 |
| `check-labels-b1.mjs` | 城市名标签自检：默认 + 拉近双视角，标签包围盒「中心+4 角」逐点判定落区 + 字号随缩放断言 |
| `shot-b1.png` / `shot-b1-hover.png` / `shot-b1-tilt.png` / `shot-b1-zoom.png` | 证据截图 |
| `shoot-prod-3d.mjs` | 成品（生产构建）里的三维地图证据截图：首页总览 / 悬停出贴纸卡 / 地区·路线·场景路由俯冲 / 路线页光带 |
| `shoot-pages.mjs` / `shoot-svg-mode.mjs` | 页面级截图与 `?map=svg` 二维模式截图脚本 |
| `probe-progress.mjs` / `probe-topics.mjs` | 站序进度与主题索引的探针脚本，用于核对动态文案 |

> **B1 结论已落地到生产**：`spike-b1.html` 的场景与几何口径已生产化为 `src/atlas3d/scene.js`（Three.js WebGPURenderer + DOM 标签/贴纸投影 + 原生 Raycaster 拾取）、`src/atlas3d/poses.js`（路由→镜头位姿）、`src/atlas3d/index.js`（常驻层与降级）；本目录仅保留试点与证据，不再是运行路径。`?map=svg` 可强制回到二维 SVG 地图。

### 实测结论

- **可行**：Three.js r187 `WebGPURenderer` 在本项目里跑通广东挤出地图。**无 WebGPU 时自动回退 WebGL 2**（headless Edge + SwiftShader 实测 `backend = WebGLBackend`，页面零控制台报错）——方案里「一套代码覆盖两种环境」成立。
- **拾取比 A2+ 简单一个量级**：Three.js 原生 `Raycaster` 直接命中挤出体并给出地市名；A2+ 要「相机逆矩阵射线 → 与 y=顶面平面求交 → (x,z)↔(lon,lat) 仿射反解 → 点在多边形」四步自算。
- **标签落区全过**：`check-labels-b1.mjs` 实测默认视角与拉近视角，22 个陆地标签「中心+4 角」全部落在自身领地，澳门按制图惯例引出海上（设计例外）；字号随缩放 9px → 13.5px 自适应生效。
- **体积**：真实 Vite 生产构建（`import * as THREE from 'three/webgpu'`）产物 **841 KB raw / 230 KB gzip**（Rollup 树摇后）。对照：echarts 完整 UMD 369 KB gz + echarts-gl 176 KB gz ≈ 545 KB gz，现行主包 79 KB gz。**Three.js 链路反而更小**，且额外拿到 TSL（纸墨材质）与计算着色器（粒子）。
- **相机**：自动取景（按陆地包围盒算距离与目标点）取代 A2+ 的多轮手动调参；A2+ 的沙盘托盘、小岛平铺（<0.15°）、远海岛礁剔除、标签锚点（内切圆极点）、澳门引线等制图结论全部沿用。
- **浏览器前提核对**：WebGPU 已在 Chrome 113+ / Edge 113+ / Firefox 141+（Windows）/ Safari 26 默认可用，但 MDN 仍标「Limited availability」而非 Baseline，Linux 覆盖不齐；CSS 滚动驱动动画随 Firefox 159（2026-10）达成 Baseline Newly Available（Chrome 115+ / Edge 115+ / Safari 26+ / Firefox 159+）。方案里的两条前提基本成立。

### 依赖注意

试点依赖 `three`、`echarts`、`echarts-gl` 均以 `npm install --no-save` 临时安装、不进 package.json。**npm 会在任一次 `--no-save` 安装时剪掉其它 extraneous 包**（本次实测：装 three 时 echarts/echarts-gl 被剪掉，旧试点页随即失效），必须一条命令装齐：

```bash
npm install --no-save three echarts echarts-gl
```

