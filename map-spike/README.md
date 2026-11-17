# 地图外部接入试点（map-spike）

> **历史验证脚本说明（2026-11 审计）**：本目录是三维地图技术选型的历史验证记录；其中 probe/shoot 脚本引用的场景/路线 id 已随主应用内容收敛变更，脚本不能直接重跑，仅作归档参考。

2026-10-31 用户决策「地图从完全自绘改为外部接入 + 样式调整」后，对 A 路线两个子方案做的并排试点。背景：项目阶段2 初始版本本就是「本地引入 ECharts + CSS 倾斜」模式（见 `作业/归档/MVP分析/技术方案总结.md`），现行 658 行自绘（真挤出）是后来为 2.5D 观感换掉的；本试点回答「换回去各长什么样、贵多少」。

| 文件 | 内容 |
| --- | --- |
| `spike-a1.html` | **A1**：ECharts 2D 地图 + CSS 倾斜假 2.5D（阶段2 同模式）。贴纸 `convertToPixel` 投影 + 反向 CSS 变换保持直立，georoam 实时重定位；滚轮缩放 0.9×—1.3×、拖拽平移 |
| `spike-a2.html` | **A2+（结合 WebGL，2026-10-31 验证通过 + 二轮改进）**：echarts-gl `geo3D` 真挤出（`regionHeight` + `viewControl`）**+ DOM 贴纸层**——JPG 贴纸经 geo3D 内部相机（`coordinateSystem.dataToPoint` + `camera.viewMatrix/projectionMatrix` 自投影）逐帧投影到屏幕坐标，视角变化实时跟随；内部 API 不可用时自动回退 scatter3D 立牌。**二轮改进（用户反馈）**：① 拖拽语义改平移——`viewControl.panMouseButton:'left'`、`rotateMouseButton:'middle'`（对齐现行地图「拖拽平移 + 独立视角控件」）；② 轮廓细腻度——`devicePixelRatio≥2` + 白边 1→0.6 + 倒角 0.6→0.25。**三轮改进（用户实测反馈：视角难看 + 贴纸抖动）**：③ 俯仰钳制 `minAlpha:28/maxAlpha:78`——拖不出侧壁贴脸的近平视角（实测请求 alpha=10 被钳到 28）；④ 贴纸防抖三层——`temporalSuperSampling` 关（持续重绘致场景游动）、贴纸量化 1px 且仅在相机运动（含停止后 300ms 缓冲）时更新 DOM、静止后冻结；⑤ **配色偏淡根因查明并修复**：postEffect/FXAA 管线本身会冲淡 geo3D 配色，关闭后由 DPR 2 独立承担抗锯齿，颜色恢复饱和、轮廓不受影响。**四轮改进（用户实测反馈：挤出体悬空、岛群成柱）**：⑥ **自制沙盘托盘**——往地图 FeatureCollection 内嵌一圈「沙盘」矩形面（`regions` 逐区域 `height:1.0`，低于陆地 `regionHeight:2.4`， 陆地嵌进托盘侧壁落地），弃用无限大的 `groundPlane`；`shot-a2-zoom.png` 珠江口拉近验证。**五轮改进（用户反馈：柱感仍未解决）**：⑦ **小岛平铺**——加载时按外环最长边拆分多边形（阈值 `FLAT_MAX_DEG=0.09°`）：小岛从陆地区域拆出、聚合为 `·屿` 平铺特征（`height:1.06`，仅高出托盘 0.06，无标签/无点击/无 tooltip）；整域皆小岛的（如澳门）平铺块沿用原名保留配色与标签；只有大岛/半岛保留挤出。珠江口万山群岛柱林消失，海岸线成实体边缘（`shot-a2-zoom.png`）。可调参数：阈值提到 ~0.14 可把担杆岛级别的岛也压平。**六轮调整（用户指示：视觉改成完全俯视）**：⑧ 默认视角 `alpha:90, beta:0, distance:100`（完全俯视、正北朝上；俯视下 170 取景偏远实测收至 100）；俯仰范围放宽 28°—90°，中/右键拖拽可随时切回立体沙盘观感。**七轮调整（用户反馈：主体离得远、留白太多）**：⑨ 平铺阈值 0.09→**0.15**（中等远岛也压平）；⑩ **托盘收紧** `[108.8,19.6,118.6,26.1]`→`[109.3,19.9,117.75,25.9]`（右侧收进 0.85°）；⑪ **远海岛礁不入图**——「东南远海区」（lon>114.8 且 lat<21.2）内的多边形整体排除，**东沙环礁**（直径约 20km 超过平铺阈值、near-shore 过滤又只作用于平铺层而漏掉）由此清除；雷州半岛/上川岛/万山群岛/南澳均不受影响；⑫ 默认距离 100→92。**内容取舍待确认**：东沙群岛（行政属汕尾，距大陆约 300km）从沙盘构图省略——现行 SVG 地图是画出的，迁移定稿时用户可否决。**八轮调整（用户指示：标签简化）**：⑬ 地名去后缀——`stripName()` 去掉「市」「特别行政区」（广州/韶关/…/香港/澳门），注册地图、regions 匹配、tooltip、点击查找全走同一简化名；ENTRIES 状态文案去重（「广州 → 广州 · 已开放」→「广州 → 已开放地区」）。**九轮调整（用户指示：贴纸对齐地市）**：⑭ 9 张贴纸坐标从文化圈散布改为**地市中心**（topo 内 official center）：虾饺→广州、肠粉→江门、烧鹅→茂名、盐焗鸡→惠州、酿豆腐→河源、围龙屋→梅州、工夫茶→潮州、牛肉丸→汕头、蚝烙→汕尾（**正式迁移时同步覆盖 `src/atlas/config.js` 的 ATLAS_STICKERS**）；⑮ 贴纸重叠水平避让（贪心推挤、位移限幅 ±110px，阶段2 同思路）——潮州/汕头、惠州/河源近邻对实测分开。**注意**：避让使卡片可偏离锚点最多 110px，视觉上仍指向原市。**十轮改造（用户指示：悬停地市块才显示贴纸卡）**：⑯ **geo3D 组件 → map3D 系列**——geo3D 组件在 2.1.0 完全不派发区域数据事件（源码里 mouseover 数据事件被注释），map3D 系列的 mousemove/mouseover/mouseout/click 都带区域名（探针 `probe-events.mjs` 实证）；逐区域 height/regions 配色在系列 data 条目上同路径可用，托盘/平铺技巧不变；⑰ **贴纸卡默认隐藏**、悬停地市显示对应卡（`pointer-events:none` 防卡片入鼠标下引发 mouseout 闪烁）；⑱ **悬停检测最终为自算拾取**——GL map3D 事件虽在，但城市名标签网格恰在城市中心，悬停标签即 mouseout 闪烁，故弃事件拾取：DOM mousemove → 相机逆矩阵射线 → 与 y=topY(=2.4) 顶面平面求交 → (x,z)↔(lon,lat) 2D 仿射反解（dataToPoint 采样自标定）→ 点在多边形判定；**实测陷阱**：`dataToPoint` 丢弃 h 恒返 y=regionHeight、`cs.transform` 不是 data→world 矩阵（含零行）、`pointToData` 不可用、`setHover` 强刷须置 `lastSigAt = performance.now()`（置 0 会让 `now-lastSigAt<300` 恒假）。默认截图变为无贴纸干净地图，`shot-a2-hover.png` = 悬停广州出虾饺卡+区域高亮+tooltip。**十一轮调整（用户反馈：城市名标签位置不恰当）**：⑲ **城市名标签改 DOM 层**——GL 自带 label 渲染在 region 质心且位置不可控（珠三角拥挤、港澳压海岸线），其网格还会干扰事件拾取；关闭 `label.show`，城市名走与贴纸同管线的 DOM 覆盖层（dataToPoint→project→量化 1px→相机静止冻结），像素微调沿用生产 `config.js` 的 `CITY_LABEL_OFFSETS` 模式并按 GL 视角重标定：深圳 [-10,-14]（辖区内陆，与海上香港 [44,26] 分离）、潮州 [2,-10]/揭阳 [-12,2]/汕头 [12,2] 三角分散、港澳粗体样式；`shot-a2.png` 验证 23 个标签（21 市+港澳）无重叠。**十二轮调整（用户反馈：放大后标签仍错位——固定像素偏移在放大时露馅）**：⑳ **大陆城市标签偏移全部归零**（贴在 dataToPoint 官方中心，任意缩放不跑位），仅潮州/揭阳/汕头/汕尾保留 ≤12px 分离微调；㉑ **港澳改「引出+引线+锚点」制图惯例**——标签在海上（香港 [46,24]、澳门 [-36,24]），SVG 引线从领地锚点连到标签、锚点 2.2px 圆点落地，缩放时整体跟随。**十三轮微调（用户指示）**：香港不用引线——标签放回领地中心（[0,0]、普通样式），仅澳门保留引出+引线+锚点。**十四轮微调（用户指示）**：澳门偏移 [-36,24]→[30,22]——引线指向右下方，标签落锚点右下开阔海面、避开珠海标签与拥挤的西岸。**十五轮微调（用户反馈：汕头/汕尾等城市名仍漂移）**：㉒ 根因是**官方 center 本身贴边**——汕头 center 在汕头港岸线上（原 [10,2] 把右半文字送进海里）→ `[-2,-2]` 回城区、汕尾 center 压海岸线（[0,6] 骑线）→ `[0,-12]` 离岸进内陆、深圳 center 贴深港界（下缘两角压香港/海面）→ `[2,-8]`、广佛 center（越秀/禅城）相距仅十几像素互相压界 → 广州 `[6,-4]`、佛山 `[-8,6]` 各让一步；验证加码：临时 5 点落区检查（标签包围盒中心+4 角逐点经十轮自算拾取管线判定落区）21 个陆地标签全过，珠海/香港/江门为小领地角部自然越界可接受、澳门引出海面为设计；`shot-a2*.png` 重新生成。**十六轮改造（用户指示：城市名自适应缩放+锚定地区模块中心）**：㉓ **锚点改领地视觉中心**——`poleCenter()` 取最大外环的内切圆极点（polylabel 同思路格元细分，0.01° 精度，凹形/临岸也保证落在领地内部深处），替代贴岸的官方 center（前十五轮漂移的总根源）；`LABEL_OFFSETS` 仅保留澳门 `[30,22]`（引出制），二十一市+香港 `[0,0]` 即全部 5 点落区合格（珠海/香港由角部越界转为全过）；㉔ **字号/偏移/引线随缩放同步缩放**——tick 以两个固定经纬点的屏幕距离比得缩放因子 f（相对首帧默认视角；量化 0.05 防 DOM 抖动、钳 0.5—3.5），字号=9px×f（0.5px 步进）、偏移×f、澳门锚点半径 2.2×f、引线粗细×f；d70 实测 9→12px；㉕ **GL 平铺块标签全关**——平铺澳门曾保留 GL 自带标签，与 DOM 引出标签重影、深缩放时与锚点圆点叠字（用户截图实证）；㉖ **修复 setView 潜伏 bug**——十轮 geo3D→map3D 后仍写 `geo3D.viewControl`，程序化视角切换自十轮起静默失效（`shot-a2-rotated/-zoom` 实为默认视角重复图），改写 `series.map3D.viewControl` 后恢复真实；注意 echarts-gl 默认 `minDistance:40`（12/20/40 实测钳在 40）；㉗ **锚点出画布的标签剔除**（±40px）——拉近后地图溢出固定画布，北侧领地被 GL 裁掉，标签不再悬到 header 上。自检脚本转正 `check-labels.mjs`（默认+拉近双视角 5 点落区+字号断言；**测试陷阱**：viewControl 阻尼尾动需 ≥3s 静置，否则 300ms 冻结的标签与实时拾取瞬时错位；采样点必须落在画布内，画布外标签跳过）。**十七轮微调（用户反馈：贴纸卡与城市名重叠）**：㉘ **图层顺序**——`#citylabels` 移到 `#stickers` 之下：贴纸卡作为悬停弹层干净盖住底下的邻市标签（此前标签层画在卡片上面，「河源」叠在卡上）；㉙ **悬停出卡的城市隐藏本市标签**——tick 内按「该市贴纸卡确已显示」（`hoverName` 命中且卡未因出画布隐藏）隐藏其城市名，卡+区域高亮+tooltip 供名，移出即恢复；非贴纸城市（如清远）悬停不受影响。探针实测：河源 卡显示/标签隐藏/移出恢复、清远 标签保留。**已知小怪**：swiftshader headless 拖拽后偶见个别区域呈蓝色（拾取缓冲伪影，真机未见，迁移后实机验收复核） |
| `shoot.mjs` | Playwright（msedge headless + swiftshader）截图脚本（含程序化转视角与模拟拖拽） |
| `check-labels.mjs` | 城市名标签自检：默认+拉近双视角下每个标签包围盒「中心+4 角」经页面自算拾取管线判定落区（陆地标签应全中自身领地；澳门引出=设计例外、画布外跳过）+ 拉近字号自适应断言；跑前先起 8899 静态服务器 |
| `shot-a1.png` / `shot-a2.png` / `shot-a2-rotated.png` / `shot-a2-dragged.png` | 试点截图（1280×860；rotated=alpha 28/beta 55 验证贴纸跟随，dragged=模拟拖拽后） |

## 怎么跑

```bash
cd 原型
python -m http.server 8899          # 任意静态服务器均可
node map-spike/shoot.mjs            # 或浏览器直接开 http://localhost:8899/map-spike/spike-a1.html
```

试点页按 `../` 相对路径取 `node_modules/` 的 echarts/echarts-gl/topojson-client 与 `src/data/geo.topo.json`。echarts/echarts-gl 以 `npm install --no-save` 临时安装（**不进 package.json**，正式迁移时再转正式依赖）。

## 实测数据与结论要点

- 体积（gzip -9 实测）：`echarts.min.js` 完整 UMD 368KB；`echarts-gl.min.js` 175KB。A1 按需引入（echarts/core）约 +120–150KB gz，且可删现行 48KB gz 的首屏预计算（`map-default.json`）部分抵消；A2+ 约 +500KB gz（约为现行主包 79KB gz 的 6 倍）。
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

