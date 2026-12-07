# 体积探针（阶段 0 配套）

回答一个问题：**把 Three.js 打包进产物（不引 CDN），主包会胖多少？**

`main.js` 只用 B1 试点真实用到的那一套 API（`WebGPURenderer` + `ExtrudeGeometry` + `MeshStandardNodeMaterial` + `Raycaster` + 灯光/线框），走一次真实 Vite 生产构建：

```bash
cd 原型
npx vite build map-spike/size-probe --outDir map-spike/size-probe/dist --emptyOutDir
```

实测（2026-11-04，three 0.187.0）：

| 产物 | raw | gzip |
| --- | --- | --- |
| `assets/index-*.js`（含 `three/webgpu` 全链路，Rollup 树摇后） | 841 KB | **230 KB** |

对照：

- echarts 完整 UMD 369 KB gz + echarts-gl 176 KB gz ≈ **545 KB gz**（A1/A2+ 试点链路）
- 2026-11-04 当时的现行产品主包为 **79 KB gz**（历史口径，随功能增长已变大）；2026-12-07 实测主入口 `main-*.js` 为 **334.2 kB raw / 110.5 kB gz**，three 已拆为独立 chunk（823.0 kB raw / 223.6 kB gz），不再随首页首屏下载
- three 未树摇的原始文件逐个 gzip 相加约 1.24 MB——**不要用这个数做决策**，Rollup 树摇后才是真实产物体积

结论：Three.js 链路在真实构建里**比 ECharts-GL 链路更小**，且额外提供 TSL（纸墨材质）与计算着色器（粒子）。
