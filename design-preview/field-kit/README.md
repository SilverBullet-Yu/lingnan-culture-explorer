# 岭南营造手记｜建筑观察台

## 当前入口 · 岭南营造手记

独立观察台已入库，继续联动检查见[建筑交接](../../docs/handoff/异步开发上下文交接.md#广州建筑观察台交接)。正式广州两站请从[主应用](../../README.md#快速开始)进入，使用[正式观察页](../../src/pages/guangzhou-architecture.js)完成学习判断。

打开 [index.html](index.html)，任选恩宁路骑楼或陈家祠正门厅。默认三维可旋转、缩放和拆解；切到“二维图纸”后保留同屏模型。点正视、右视、俯视中的可见部分，或直接在模型中点选。第四格展示整体或选中组的轴测详图。索引和“下一件”也可切换。纸条随构件展示名称、作用、文化背景、出处和外包尺寸。

感想按建筑保存在当前浏览器，沿用 `lingnan.architecture.reflection.0` 和 `.1` 两个键，可合并导出文本。存储不可用时仅留本页，离开前先导出。独立看样不记站点、不发章。[观察方案](../../docs/岭南建筑探究母版方案.md) · [末版复核](../../docs/开发进度.md#建筑构件联动复核) · [接手分工](../../docs/handoff/异步开发上下文交接.md#广州建筑观察台交接)

## 构件与生成文件

| 建筑 | 构件组（按页面顺序） | 参数口径 |
| --- | --- | --- |
| 恩宁路骑楼 | 临街廊柱、柱间横梁、首层铺面、跨廊楼板、上层楼身与阳台、窗带与窗框、屋顶与山花、街面与通廊铺地 | 模型单位，不换算为米 |
| 陈家祠正门厅 | 前檐石柱与横枋、硬山屋面与屋脊、封火山墙、围护墙体、正门与门框、台基与踏步 | 模型标注为米，不是实测值 |

[生成脚本](build-models.mjs)读取两份正式模型 HTML，只在离线副本中注入构件和相机接口。若原模型的打包标识改变，先检查注入锚点，不绕过唯一性检查。[投影源码](projection.js)从完整态三角面取投影和尺寸；[页面脚本](study.js)维护构件词条与选中状态。图纸各自缩放，尺寸为整组外包范围，不是施工标注。

仅查看无需构建。拷贝时保留入口、`study.css`、`models.js`、`projection.bundle.js` 和 `study.js` 的相对位置，保留许可文件。仅在上游变化且已备份后，从原型仓根目录按需执行对应命令，勿手改生成文件：

~~~powershell
node design-preview/field-kit/build-models.mjs
node_modules/.bin/esbuild.cmd design-preview/field-kit/projection.js --bundle --format=iife --global-name=Draft --minify --outfile=design-preview/field-kit/projection.bundle.js
~~~

## 独立看样与正式页面

1. [食桌四幕原稿](../food-table/index.html)保留示例局。实际退局、结算和图鉴见[食桌回归](../../tests/e2e/food-table.spec.js)，查阅菜品另走[美食百科](../../src/food/book.js)。
2. [手动三幕](../workshop/index.html)和[沉浸操作](../workshop/immersive/index.html)用于比较操作与镜头。检查手势示范、工序知识、作品保存与测验时，进入[正式工坊](../../docs/墩头蓝染坊并入清单.md)。
3. [地图看样](../map/index.html)用于观察构图。正式[首页](../../src/pages/home.js)从三个地点进入[探索场景](../../src/pages/guangzhou-explore.js)。广州建筑行程包含两站，独立观察台中的感想不写入这两站。
