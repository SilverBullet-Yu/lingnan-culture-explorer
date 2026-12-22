# 岭南营造手记｜建筑观察台与历史素材

2026-12-18 · [岭南营造手记](index.html) · [旧版双站手记](notebook.html) · [旧版整页截图](journal.jpg)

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

现存 `study-preview.jpg` 和早期构件截图不代表末版同屏布局。今昔对照与收录照片已撤下，旧照片及对照截图仅留档。下列试雨、取景和漫游素材不用于续作。

## 历史看样 · 骑楼听雨与祠前寻门

[建筑现场](scene.html)沿用染坊的全屏构图。骑楼用[项目街景](../../public/assets/gz-arcade.png)模拟落雨，拖动圆环比较街面与廊下，在同一测点切换廊顶。陈家祠用[实拍](hall.jpg)横向取景，比较墙面和中央入口。切换场景保留当前页的观察位置。两处均可用方向键操作，图源按钮内附说明。

陈家祠照片来自[维基共享资源，作者钉钉](https://commons.wikimedia.org/wiki/File:Chen_Clan_Ancestral_Hall,_Guangzhou.jpg)，2021 年 12 月 28 日摄。原图与页面调色、取景改编遵循[署名－相同方式共享 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。分发时保留署名与许可。骑楼原图的公开使用范围仍待核实。

雨线和开口是教学叠加，模型没有真实切割。测点横向移动，判定依据是本图预设区域。下方九张图属于旧版手记，保留作结构对照。

## 独立看样与正式页面

1. [食桌四幕原稿](../food-table/index.html)保留示例局。实际退局、结算和图鉴见[食桌回归](../../tests/e2e/food-table.spec.js)，查阅菜品另走[美食百科](../../src/food/book.js)。
2. [手动三幕](../workshop/index.html)和[沉浸操作](../workshop/immersive/index.html)用于比较操作与镜头。检查手势示范、工序知识、作品保存与测验时，进入[正式工坊](../../docs/墩头蓝染坊并入清单.md)。
3. [地图看样](../map/index.html)用于观察构图。正式[首页](../../src/pages/home.js)从三个地点进入[探索场景](../../src/pages/guangzhou-explore.js)。广州建筑行程包含两站，独立观察台中的感想不写入这两站。

## 四章预览的织染素材

[十一幕静态分镜](../岭南游纪·四章十一幕.html)供排镜。[八幕入口](../routes/experience/index.html)尚未加载织染。先补从第八幕进入织布、跨章返回、离幕收声和错误动作不盖印的测试，再接入已有的织染脚本。

| 来源 | 使用方式 |
| --- | --- |
| [摄影图集](../workshop/immersive/photo.png) · [三维图集](../workshop/immersive/render.png) | 均为 2172 × 724，横向每格 724，依次织布、浸染、晾晒。画布裁切沿用现有绘制代码，不拉伸整幅图。 |
| [布纹](../../public/workshop/assets/cloth-grain.jpg) · [绘制代码](../workshop/immersive/paint.js) | 织入的行、纹样和染色状态叠加到场景上。切图时沿用当前作品，不能用成品图代替。 |

## 历史看样 · 广州建筑双站手记

按[试雨旧稿第七节](../../docs/岭南建筑探究母版方案-试雨旧稿.md)准备。以下图片来自本地教学示意，使用范围暂限设计讨论，公开许可待核。点击手记的按钮切换示例，文字不会写入正式学习记录。

| 画面 | 带界面参考 | 可复用图 | 开发边界 |
| --- | --- | --- | --- |
| 预测 | [街坊委托](predict.jpg) | [起终点](plate-predict.jpg) | 旧稿预留画线，不是当前任务。 |
| 连续遮蔽 | [试雨甲](whole.jpg) | [收伞](plate-whole.jpg) | 与缺口图保持同一机位、路线和雨向。 |
| 中间缺口 | [试雨乙](gap.jpg) | [撑伞](plate-gap.jpg) | 比较楼板、水纹和伞。不能据固定图片判断学生自画路线。 |
| 正门厅 | [原模型](../../public/architecture/chen-clan-entrance-hall/index.html) | [正面](front.png) · [侧面](side.png) | 完整态关闭标注，比较柱后是墙还是开口。禁止把侧墙示意当实测。 |

[试雨原稿](../恩宁路骑楼·一场雨的考验.html)截取为 1600 × 900，去界面版仍保留场景内提示和人物。正门厅为 1600 × 830，昼间、缩放 1.65，正面与斜侧的方位弧度分别为 0 和 −0.98。图片只供对照，后续标点要跟随模型位置。手记截图中的文字为示例。

旧稿以比较遮蔽和辨认入口为目标。自主画线、试走和拍照不列入当前建筑观察台。


## 历史看样 · 雨过西关骑楼漫游

[进入三维街段](walk.html) · [起点画面](walk-preview.jpg)

用 WASD 或左下摇杆走到花砖上的试雨标记，拖动画面环顾。打开廊顶，抬头观察，再合上廊顶。保持位置比较淋雨状态。还可从两根柱子之间横穿到街面。上下键前进后退，左右键转身，Q、E 抬头低头。

街段为原创教学示意。商铺招牌为虚构。忽略侧风和反溅。仅骑楼开放自由漫游，陈家祠保留实拍取景。未接入正式成绩或学习记录。

修改 world.js 和 walk.js 后在原型根目录执行下方命令。分发时保留 three.LICENSE.txt。

~~~sh
node_modules/.bin/esbuild.cmd design-preview/field-kit/walk.js --bundle --format=iife --minify --outfile=design-preview/field-kit/walk.bundle.js
~~~
