# 闵行大奖赛 · 上海交大虚拟街道赛道

**Minhang Grand Prix**　/　Blender 场景与车载相机动画　/　v1.0

**[打开三维赛道预览](https://goudomahan.github.io/Minhang-Grand-Prix/)**　·　[直达 T16 致远湖大弧](https://goudomahan.github.io/Minhang-Grand-Prix/#T16)　·　[看湖弯车载实渲](https://goudomahan.github.io/Minhang-Grand-Prix/#view-4795)

在浏览器里拖动旋转、缩放校园沙盘，点弯号跳转，按播放键看 **1:39.180** 的模拟参考圈。切到「车载实渲」可查看 10 处机位的高清静帧，点「在赛道上定位」可回到相应时刻。复制地址栏的链接就能分享所选弯道或机位。

![起终点直道的维修楼、发车灯和看台](preview/start.png)

从起终点直道出发，经过三餐和李政道图书馆，穿过思源南路桥洞，再经东转、东区宿舍，沿致远湖的 9° 横坡大弧回到发车线。这是一条基于上海交通大学闵行校区创作的虚拟街道赛道，独立制作，与校方及现实赛事机构无隶属关系。

**[下载模型包 · ZIP](https://github.com/GoudoMahan/Minhang-Grand-Prix/releases/download/v1.0/Minhang_Grand_Prix_v1.0.zip)**　·　[版本说明和 SHA-256](https://github.com/GoudoMahan/Minhang-Grand-Prix/releases/tag/v1.0)　·　[素材署名](CREDITS.md)　·　[许可范围](LICENSE.md)

网页版使用第 53 版赛道简化生成的沙盘，支持 WebGL 2，设备不支持时自动切换到平面图。完整的可编辑 Blender 工程在发行页的 `Minhang_Grand_Prix_v1.0.zip` 中。GitHub 自动生成的 Source code 压缩包不含该工程。

![R2 全圈示意与主要参数](preview/circuit.svg)

## 第一次打开

1. 解压后用 Blender 打开 `Minhang_Grand_Prix_v1.0.blend`。工程以 Blender 5.3.1 保存和验证，所有贴图已打包，无需插件或自动执行脚本。
2. 默认停在第 **4938** 帧的发车直道。视口用简化色方便编辑，按 **F12** 查看 Cycles 材质、光影和护网。下面的预览均由该赛道场景以 1920 × 1080 渲染。
3. 想从发车线开始就跳到第 **1** 帧。连续相机覆盖第 1–4959 帧，按 50 fps 计算一圈 99.18 秒。时间线标记可用于跳到各路段。
4. 这是高精度场景，约 3162 万个三角面。内存紧张时可按集合查看，试渲时可将分辨率百分比改成 50%。首次加载和材质编译需要时间，视口播放速度取决于硬件。

## 沿途机位

| 三餐临街 · 第 476 帧 | 李政道图书馆 · 第 1237 帧 |
| --- | --- |
| ![三餐临街](preview/dining.png) | ![李政道图书馆](preview/library.png) |
| **思源南路下穿 · 第 2773 帧** | **致远湖大弧 · 第 4499 帧** |
| ![思源南路下穿](preview/underpass.png) | ![致远湖大弧](preview/lake.png) |

## 工程内容

- **01–14**　校园、路面、围网、护墙、维修区、看台及周边环境，分成 4703 个可编辑网格对象。工程单位为米，+X 东、+Y 北、+Z 上。
- **15**　连续车载相机和 39 台定位相机。**16** 为日照。
- **17**　默认隐藏。开启后可分别查看路面中心线、参考行车线、车载相机轨迹，以及起终点和两处分段计时线。
- **航拍**　建议新建相机，先关闭渲染属性中的简化剔除，并将新相机远裁剪设为 5000 米或更远。默认车载相机按近景设置。

场景基于 B4R-R2 第 53 版制作。赛道设施、部分道路和横坡为虚拟设计。工程包含静态赛道环境及相机动画，不含赛车、车手、音轨、转播包装和可驾驶游戏。相机用于创作预览，所示路线与圈速不适用于现实驾驶。

## 已知限制与反馈

树冠透光、围网、玻璃及路面磨耗由 Cycles 材质重建，与原跑圈画面有差别。已核对代表性静帧和整圈相机数据，尚未逐帧检查整圈动态渲染。欢迎在 [Issues](https://github.com/GoudoMahan/Minhang-Grand-Prix/issues) 提供 Blender 版本、帧号和问题截图。

---

**English** · [Explore the interactive circuit and onboard stills](https://goudomahan.github.io/Minhang-Grand-Prix/) · A fictional 5.591 km, 16-turn street circuit set on the Minhang campus of Shanghai Jiao Tong University. The [v1.0 download](https://github.com/GoudoMahan/Minhang-Grand-Prix/releases/tag/v1.0) includes a self-contained Blender scene with packed textures and a 50 fps onboard camera lap. Open in Blender 5.3.1 and press F12 to render. Independent, unofficial project. See [credits](CREDITS.md) and [license notes](LICENSE.md).
