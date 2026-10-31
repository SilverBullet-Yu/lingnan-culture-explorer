# 地图外部接入试点（map-spike）

2026-10-31 用户决策「地图从完全自绘改为外部接入 + 样式调整」后，对 A 路线两个子方案做的并排试点。背景：项目阶段2 初始版本本就是「本地引入 ECharts + CSS 倾斜」模式（见 `作业/归档/MVP分析/技术方案总结.md`），现行 658 行自绘（真挤出）是后来为 2.5D 观感换掉的；本试点回答「换回去各长什么样、贵多少」。

| 文件 | 内容 |
| --- | --- |
| `spike-a1.html` | **A1**：ECharts 2D 地图 + CSS 倾斜假 2.5D（阶段2 同模式）。贴纸 `convertToPixel` 投影 + 反向 CSS 变换保持直立，georoam 实时重定位；滚轮缩放 0.9×—1.3×、拖拽平移 |
| `spike-a2.html` | **A2+（结合 WebGL，2026-10-31 验证通过 + 二轮改进）**：echarts-gl `geo3D` 真挤出（`regionHeight` + `viewControl`）**+ DOM 贴纸层**——JPG 贴纸经 geo3D 内部相机（`coordinateSystem.dataToPoint` + `camera.viewMatrix/projectionMatrix` 自投影）逐帧投影到屏幕坐标，视角变化实时跟随；内部 API 不可用时自动回退 scatter3D 立牌。**二轮改进（用户反馈）**：① 拖拽语义改平移——`viewControl.panMouseButton:'left'`、`rotateMouseButton:'middle'`（对齐现行地图「拖拽平移 + 独立视角控件」）；② 轮廓细腻度——`devicePixelRatio≥2` + 白边 1→0.6 + 倒角 0.6→0.25。**三轮改进（用户实测反馈：视角难看 + 贴纸抖动）**：③ 俯仰钳制 `minAlpha:28/maxAlpha:78`——拖不出侧壁贴脸的近平视角（实测请求 alpha=10 被钳到 28）；④ 贴纸防抖三层——`temporalSuperSampling` 关（持续重绘致场景游动）、贴纸量化 1px 且仅在相机运动（含停止后 300ms 缓冲）时更新 DOM、静止后冻结；⑤ **配色偏淡根因查明并修复**：postEffect/FXAA 管线本身会冲淡 geo3D 配色，关闭后由 DPR 2 独立承担抗锯齿，颜色恢复饱和、轮廓不受影响。**四轮改进（用户实测反馈：挤出体悬空、岛群成柱）**：⑥ **自制沙盘托盘**——往地图 FeatureCollection 内嵌一圈「沙盘」矩形面（`regions` 逐区域 `height:1.0`，低于陆地 `regionHeight:2.4`， 陆地嵌进托盘侧壁落地），弃用无限大的 `groundPlane`；`shot-a2-zoom.png` 珠江口拉近验证。**五轮改进（用户反馈：柱感仍未解决）**：⑦ **小岛平铺**——加载时按外环最长边拆分多边形（阈值 `FLAT_MAX_DEG=0.09°`）：小岛从陆地区域拆出、聚合为 `·屿` 平铺特征（`height:1.06`，仅高出托盘 0.06，无标签/无点击/无 tooltip）；整域皆小岛的（如澳门）平铺块沿用原名保留配色与标签；只有大岛/半岛保留挤出。珠江口万山群岛柱林消失，海岸线成实体边缘（`shot-a2-zoom.png`）。可调参数：阈值提到 ~0.14 可把担杆岛级别的岛也压平。**六轮调整（用户指示：视觉改成完全俯视）**：⑧ 默认视角 `alpha:90, beta:0, distance:100`（完全俯视、正北朝上；俯视下 170 取景偏远实测收至 100）；俯仰范围放宽 28°—90°，中/右键拖拽可随时切回立体沙盘观感。**七轮调整（用户反馈：主体离得远、留白太多）**：⑨ 平铺阈值 0.09→**0.15**（中等远岛也压平）；⑩ **托盘收紧** `[108.8,19.6,118.6,26.1]`→`[109.3,19.9,117.75,25.9]`（右侧收进 0.85°）；⑪ **远海岛礁不入图**——「东南远海区」（lon>114.8 且 lat<21.2）内的多边形整体排除，**东沙环礁**（直径约 20km 超过平铺阈值、near-shore 过滤又只作用于平铺层而漏掉）由此清除；雷州半岛/上川岛/万山群岛/南澳均不受影响；⑫ 默认距离 100→92。**内容取舍待确认**：东沙群岛（行政属汕尾，距大陆约 300km）从沙盘构图省略——现行 SVG 地图是画出的，迁移定稿时用户可否决。**八轮调整（用户指示：标签简化）**：⑬ 地名去后缀——`stripName()` 去掉「市」「特别行政区」（广州/韶关/…/香港/澳门），注册地图、regions 匹配、tooltip、点击查找全走同一简化名；ENTRIES 状态文案去重（「广州 → 广州 · 已开放」→「广州 → 已开放地区」）。**九轮调整（用户指示：贴纸对齐地市）**：⑭ 9 张贴纸坐标从文化圈散布改为**地市中心**（topo 内 official center）：虾饺→广州、肠粉→江门、烧鹅→茂名、盐焗鸡→惠州、酿豆腐→河源、围龙屋→梅州、工夫茶→潮州、牛肉丸→汕头、蚝烙→汕尾（**正式迁移时同步覆盖 `src/atlas/config.js` 的 ATLAS_STICKERS**）；⑮ 贴纸重叠水平避让（贪心推挤、位移限幅 ±110px，阶段2 同思路）——潮州/汕头、惠州/河源近邻对实测分开。**注意**：避让使卡片可偏离锚点最多 110px，视觉上仍指向原市。**十轮改造（用户指示：悬停地市块才显示贴纸卡）**：⑯ **geo3D 组件 → map3D 系列**——geo3D 组件在 2.1.0 完全不派发区域数据事件（源码里 mouseover 数据事件被注释），map3D 系列的 mousemove/mouseover/mouseout/click 都带区域名（探针 `probe-events.mjs` 实证）；逐区域 height/regions 配色在系列 data 条目上同路径可用，托盘/平铺技巧不变；⑰ **贴纸卡默认隐藏**、悬停地市显示对应卡（`pointer-events:none` 防卡片入鼠标下引发 mouseout 闪烁）；⑱ **悬停检测最终为自算拾取**——GL map3D 事件虽在，但城市名标签网格恰在城市中心，悬停标签即 mouseout 闪烁，故弃事件拾取：DOM mousemove → 相机逆矩阵射线 → 与 y=topY(=2.4) 顶面平面求交 → (x,z)↔(lon,lat) 2D 仿射反解（dataToPoint 采样自标定）→ 点在多边形判定；**实测陷阱**：`dataToPoint` 丢弃 h 恒返 y=regionHeight、`cs.transform` 不是 data→world 矩阵（含零行）、`pointToData` 不可用、`setHover` 强刷须置 `lastSigAt = performance.now()`（置 0 会让 `now-lastSigAt<300` 恒假）。默认截图变为无贴纸干净地图，`shot-a2-hover.png` = 悬停广州出虾饺卡+区域高亮+tooltip。**十一轮调整（用户反馈：城市名标签位置不恰当）**：⑲ **城市名标签改 DOM 层**——GL 自带 label 渲染在 region 质心且位置不可控（珠三角拥挤、港澳压海岸线），其网格还会干扰事件拾取；关闭 `label.show`，城市名走与贴纸同管线的 DOM 覆盖层（dataToPoint→project→量化 1px→相机静止冻结），像素微调沿用生产 `config.js` 的 `CITY_LABEL_OFFSETS` 模式并按 GL 视角重标定：深圳 [-10,-14]（辖区内陆，与海上香港 [44,26] 分离）、潮州 [2,-10]/揭阳 [-12,2]/汕头 [12,2] 三角分散、港澳粗体样式；`shot-a2.png` 验证 23 个标签（21 市+港澳）无重叠。**十二轮调整（用户反馈：放大后标签仍错位——固定像素偏移在放大时露馅）**：⑳ **大陆城市标签偏移全部归零**（贴在 dataToPoint 官方中心，任意缩放不跑位），仅潮州/揭阳/汕头/汕尾保留 ≤12px 分离微调；㉑ **港澳改「引出+引线+锚点」制图惯例**——标签在海上（香港 [46,24]、澳门 [-36,24]），SVG 引线从领地锚点连到标签、锚点 2.2px 圆点落地，缩放时整体跟随。**十三轮微调（用户指示）**：香港不用引线——标签放回领地中心（[0,0]、普通样式），仅澳门保留引出+引线+锚点。**十四轮微调（用户指示）**：澳门偏移 [-36,24]→[30,22]——引线指向右下方，标签落锚点右下开阔海面、避开珠海标签与拥挤的西岸。**十五轮微调（用户反馈：汕头/汕尾等城市名仍漂移）**：㉒ 根因是**官方 center 本身贴边**——汕头 center 在汕头港岸线上（原 [10,2] 把右半文字送进海里）→ `[-2,-2]` 回城区、汕尾 center 压海岸线（[0,6] 骑线）→ `[0,-12]` 离岸进内陆、深圳 center 贴深港界（下缘两角压香港/海面）→ `[2,-8]`、广佛 center（越秀/禅城）相距仅十几像素互相压界 → 广州 `[6,-4]`、佛山 `[-8,6]` 各让一步；验证加码：临时 5 点落区检查（标签包围盒中心+4 角逐点经十轮自算拾取管线判定落区）21 个陆地标签全过，珠海/香港/江门为小领地角部自然越界可接受、澳门引出海面为设计；`shot-a2*.png` 重新生成。**已知小怪**：swiftshader headless 拖拽后偶见个别区域呈蓝色（拾取缓冲伪影，真机未见，迁移后实机验收复核） |
| `shoot.mjs` | Playwright（msedge headless + swiftshader）截图脚本（含程序化转视角与模拟拖拽） |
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
