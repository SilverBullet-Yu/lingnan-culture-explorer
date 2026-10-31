# 地图外部接入试点（map-spike）

2026-10-31 用户决策「地图从完全自绘改为外部接入 + 样式调整」后，对 A 路线两个子方案做的并排试点。背景：项目阶段2 初始版本本就是「本地引入 ECharts + CSS 倾斜」模式（见 `作业/归档/MVP分析/技术方案总结.md`），现行 658 行自绘（真挤出）是后来为 2.5D 观感换掉的；本试点回答「换回去各长什么样、贵多少」。

| 文件 | 内容 |
| --- | --- |
| `spike-a1.html` | **A1**：ECharts 2D 地图 + CSS 倾斜假 2.5D（阶段2 同模式）。贴纸 `convertToPixel` 投影 + 反向 CSS 变换保持直立，georoam 实时重定位；滚轮缩放 0.9×—1.3×、拖拽平移 |
| `spike-a2.html` | **A2**：echarts-gl `geo3D` 真挤出（`regionHeight` + `viewControl` 俯仰/旋转，与现行地图的旋转/俯视能力对齐）。贴纸只能 scatter3D 立牌（gl 系列无 `convertToPixel`，JPG 贴纸无法直接用） |
| `shoot.mjs` | Playwright（msedge headless + swiftshader）截图脚本 |
| `shot-a1.png` / `shot-a2.png` | 试点截图（1280×860） |

## 怎么跑

```bash
cd 原型
python -m http.server 8899          # 任意静态服务器均可
node map-spike/shoot.mjs            # 或浏览器直接开 http://localhost:8899/map-spike/spike-a1.html
```

试点页按 `../` 相对路径取 `node_modules/` 的 echarts/echarts-gl/topojson-client 与 `src/data/geo.topo.json`。echarts/echarts-gl 以 `npm install --no-save` 临时安装（**不进 package.json**，正式迁移时再转正式依赖）。

## 实测数据与结论要点

- 体积（gzip -9 实测）：`echarts.min.js` 完整 UMD 368KB；`echarts-gl.min.js` 175KB。A1 按需引入（echarts/core）约 +120–150KB gz，且可删现行 48KB gz 的首屏预计算（`map-default.json`）部分抵消；A2 约 +500KB gz（约为现行主包 79KB gz 的 6 倍）。
- 观感：A1 = 平面着色图 + 固定倾角，贴纸完整保留但无侧壁/底座；A2 = 真挤出 + 自由视角，最接近现行观感，但 JPG 贴纸退化为图钉立牌。
- 两方案共同代价：canvas 渲染没有逐地区 DOM 节点——现行 SVG 地图的每地区 `aria-label`/键盘焦点退化（R-08 相关），等价入口由地区/主题索引页承担；e2e 里依赖 SVG path / `data-adcode` 的断言需改写。
- 授权口径不变：两方案用的仍是本地 DataV 来路数据，§6-12 现状原样保留（外部渲染引擎 ≠ 数据合规）。
