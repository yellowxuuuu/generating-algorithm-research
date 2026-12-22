# 游戏程序化生成研究笔记

**[在线打开生成算法实验室](https://yellowxuuuu.github.io/generating-algorithm-research/)** · [试玩《归燕》](https://yellowxuuuu.github.io/generating-algorithm-research/afterglance/wing/index.html?seed=12) · [书架观察台](https://yellowxuuuu.github.io/generating-algorithm-research/afterglance/wing/index.html?seed=12&split&fly&pause&tries=0&details=6) · [第五次实验报告](https://yellowxuuuu.github.io/generating-algorithm-research/#report/wing)

[试玩《无址》](https://yellowxuuuu.github.io/generating-algorithm-research/afterglance/home/index.html) · [自由视角](https://yellowxuuuu.github.io/generating-algorithm-research/afterglance/home/index.html?seed=12&fly&pause) · [第四次实验报告](https://yellowxuuuu.github.io/generating-algorithm-research/#report/home) · [《移间》](https://yellowxuuuu.github.io/generating-algorithm-research/#report/rooms) · [《错页馆》](https://yellowxuuuu.github.io/generating-algorithm-research/#report/library) · [《折界》](https://yellowxuuuu.github.io/generating-algorithm-research/#report)

公开网页无需登录。双击项目根目录的 `index.html`，可离线通读研究综述，查看 9 章专题笔记、19 个互动实验和 28 张术语图卡。图形由浏览器实时计算，论文、视频和源代码的外部链接需要联网。学习进度保存在当前浏览器中，按网址分别记录。

顶部的「实验报告」收录 Three.js 实验。报告可以离线阅读。原型需要 WebGL 2，单击画面控制视角，WASD 移动，V 切换线框，Esc 释放鼠标。

- [《归燕》家具的局部变化](index.html#report/wing)把视锥判定放到书格、枝叶和被面的绗缝上。注视封蜡，再跟着亮点转头。按 H 调参，G 返回书桌，完成后按 G 重玩。[单独观察书架](afterglance/wing/index.html?seed=12&split&fly&pause&tries=0&details=6)时按 N 单步，C 切回玩家，P 连续生成。另有[纯探索](afterglance/wing/index.html?free)与[完整路线](index.html#report/letters)。
- [《无址》无限室内](index.html#report/home)让房间跟随玩家向外生成，随时改写背后或被墙和家具遮住的地方。按 C 切换自由视角，按 E 与家具互动。可以[移动一盏灯](index.html#report/cover)测试遮挡，再对照[六套客厅布置](index.html#report/living)。
- [《移间》约束生成](index.html#report/rooms)让视野外的隔墙、门和房间逐步变化。用 [M 键平面图](afterglance/rooms/index.html?seed=389&map)观察改建，按 P 暂停或恢复，N 单步尝试。也可以[转动视锥](index.html#report/moves)，给一次真实的开门提案[调节温度](index.html#report/heat)。
- [《错页馆》室内实验](index.html#report/library)沿视锥外的平面切开双层图书馆。切换[通路平面图](index.html#report/join)，再看[楼梯碰头的剖面](index.html#report/stair)。[进入报告中的图书馆](afterglance/bindery/index.html?seed=57024)或[随机生成另一座](afterglance/bindery/index.html)。
- [《折界》曲面实验](index.html#report)从实景与线框对照图开始。拖动白线比较更新前后，接着查看[空间剖面](index.html#report/field)、[三角面生成](index.html#report/mesh)和[视锥保护](index.html#report/guard)。[进入曲面原型](afterglance/index.html)。

首页是连续九节的[研究综述《转身之后，还是同一间屋子吗？》](index.html#essay/1)。跟着一把钥匙从抽屉走到书房，依次追问种子能重建什么、怎样检查路线、哪些局部可以替换，以及怎样判断游戏里的变化是否有意义。五幅例图和表格随正文呈现。正文中的本地链接通往相关实验与专题，点顶部的“返回综述”可以从离开的段落接着读。

专题笔记从[河流怎样入海](index.html#notes/1)开始。点一块陆地，切换“分区、数高度、入海”三个步骤，再试着判断河水要跨几条边。也可以直接去[客厅找变化](index.html#notes/4)、[反推推箱谜题](index.html#notes/5)，或用[看图猜词](index.html#terms/quiz)练习六道题。每章的调研原文直接呈现全文和整表，也可选择逐条阅读。

互动实验建议从[噪声地形生成](index.html#lab/noise)开始。点击播放，看一张网格长成岛屿。点选海滩上的一格，升高海平面，比较地面高度和水位。下方的剖面图会跟着选中的行变化。接着试[回头时的房间](index.html#lab/turn)和[钥匙、门与捷径](index.html#lab/lock)，看看“东西还在”和“玩家能拿到”分别怎样验证。

实验采用自编的小规模教学模型。世界模型一课用水量推演演示回访检验，声音一课用合成波形演示衰减。具体论文的实验条件和证据范围见各章笔记。

## 归燕 · 复现实验

在根目录运行 `node afterglance/wing/check.cjs --sample`，检查部件范围、独立生成、任务可达性和四次完整归巢流程。种子 0 到 9 各站定 80 轮，关闭任务，统计大件和部件各自在当前房间、两米内的替换次数。

用 `node tools/capture-home.mjs wing` 启动一次性本机服务，打开打印的网址，浏览器将重绘书架图版并比较固定机位的像素。拍摄时固定任务动画，前八轮只更新小部件，接着检查门框、窄画幅、俯仰和线框。使用 `node tools/test-lab.mjs` 校验离线报告、图版和互动示意图。

## 无址 · 试玩记录

打开[暂停的自由视角](https://yellowxuuuu.github.io/generating-algorithm-research/afterglance/home/index.html?seed=12&fly&pause)，在 16∶9 画幅下按四次 N。左前方的客厅变成厨房，小窗里的餐桌保持原样。橙框标出移走的家具，青绿色标出新增的家具。P 切换连续改建，M 查看平面图。自由观察时用 WASD 平移、Q 和 E 升降，按 C 回到玩家眼中。观察相机在玩家周围 12.5 米内活动。

| 种子 12 | 初始画面 | 第 4 轮结束 |
| --- | --- | --- |
| 隔墙后 | ![客厅与沙发](lab/home/back-0.webp) | ![厨房的灶台和水槽](lab/home/back-44.webp) |
| 玩家视角 | ![穿过木门能看见餐桌](lab/home/front-0.webp) | ![门与餐桌保持原样](lab/home/front-44.webp) |

[从抽屉柜旁边开始](https://yellowxuuuu.github.io/generating-algorithm-research/afterglance/home/index.html?seed=71&pause)，向右下看，中心出现空心圆时按 E、空格或单击。也可拉窗帘、开柜门、整理床铺、点亮台灯、开水龙头或开灶。触屏轻点中央互动，双击左上角暂停或继续，右上角看平面图，左下角切视角，右下角单步。

[空间生成](afterglance/home/space.js)在视距以外接起新的房间，整间回收远处的旧空间。地图可不断延伸，保留单层直角结构。窗景用着色器随机生成，活动范围在室内。[遮挡检查](afterglance/home/veil.js)只使用更新前后都存在的实心遮挡面。[家具布置](afterglance/home/life.js)兼顾通行、用途、采光、隐私与摆放距离。

## 移间 · 试玩记录

种子 389，16∶9 固定机位。程序在 26 次提案中采纳了 8 次，房间从 21 间变成 22 间。打开[暂停的调试画面](https://yellowxuuuu.github.io/generating-algorithm-research/afterglance/rooms/index.html?seed=389&map&pause)，保持朝向，按四次 N。橙色虚线标出拆去的墙段，绿色实线标出新墙，蓝色区域是视锥保护区。

| 同一机位 | 改建前 | 八次改建后 |
| --- | --- | --- |
| 身后 | ![左侧门洞通向窗边](lab/rooms/back-0.webp) | ![侧门封上，尽头出现新门](lab/rooms/back-44.webp) |
| 正前方 | ![格栅下的门通向长椅](lab/rooms/front-0.webp) | ![门框与远处长椅保持原样](lab/rooms/front-44.webp) |

[平面生成器](afterglance/rooms/plan.js)在连续坐标上拆分、合并房间，平移或转向隔墙，调整门的位置和邻接关系。门洞净空、全楼连通性、两帧视锥与脚边保护是硬约束。房间比例、开门位置、通行和密度决定代价，按 Metropolis 接受规则决定是否改建。固定外框内只做单层直角房间。每一刻都能走通，原路仍可能消失。

## 错页馆 · 试玩记录

把相机固定在楼梯前，种子取 57024。约 2.24 秒内，身后发生三次拼接。对比第一排门楣上方的高窗和平台，再看第二排的桌沿与楼梯。

| 同一机位 | 拼接前 | 三次拼接后 |
| --- | --- | --- |
| 身后 | ![身后的门楣与高窗](lab/bindery/back-0.webp) | ![门口换成跨廊和书架](lab/bindery/back-44.webp) |
| 正前方 | ![正前方的长桌和楼梯](lab/bindery/front-0.webp) | ![原位的长桌和楼梯](lab/bindery/front-44.webp) |

**画面接得上，路线仍可能断掉。** 正前方 45,211 条三角面记录保持一致。这版试玩评价一般。拼接时程序沿旧门口挖出一段通道，更远的路线仍可能遇上断廊和死路。

连续函数能描述薄墙，采样间距决定能否捕捉它。10 厘米的墙夹在两个相距 25 厘米的采样点正中时，两端都落在墙外。这次改用[有厚度的构件](afterglance/bindery/plan.js)，用[平面逐面裁切、封口并扣除通道](afterglance/bindery/cut.js)。[测试脚本](afterglance/bindery/check.cjs)还保留了种子 50470 的失败案例。第六级踏步离桥底恰好 1.87 米，再上一级就会撞头。

## 每次实验结束时

1. 保留可运行的原型和已有报告的链接。把新报告加入学习网页的「实验报告」，并从相关章节链接过去。原型内保持无文字。
2. 记录想验证的问题、设计取舍、实际试玩评价和局限。用同一种子、同一机位的实景对照展示变化，配图拆解关键计算。保留失败案例，标明复现步骤，把待验证的猜想单独列出。
3. 运行下方的网页检查与本次实验的专项测试。核对报告中的图、数据和原型链接，再同步到 GitHub。发布后打开在线报告和原型，确认读者能从网页复现这次观察。

GitHub Pages 从公开仓库的 `main` 分支根目录自动发布。保留根目录的 `.nojekyll`，使用相对路径引用资源。每次推送后，在 Actions 中确认 Pages 部署成功，再用匿名请求检查最新报告、图片和原型。原 [ChatGPT Sites 版本](https://pcg-reading-lab.hummingpapaya17.chatgpt.site/) 作为迁移时的备份保留。

<details>
<summary>操作和维护方法</summary>

- 点击播放键开始或暂停，拖进度条回看。页面空白处可用空格键和左右方向键。地图上的点选标记会保留到下一步，点击说明旁的关闭按钮可返回步骤讲解。
- 实验与笔记用网址中的 `#lab/noise`、`#notes/1` 等片段定位。复制网页时保留 `index.html`、`lab/`、`afterglance/` 和 `research/` 的相对位置。
- 报告正文在 `lab/report.js`，交互图在 `lab/report-figures.js`，剖面复用 `afterglance/field.js`。运行 `node afterglance/check-surface.cjs` 复核报告中的几何测试。运行 `node tools/test-lab.mjs` 可核对图像和剖面数值。需要重拍实景时，运行 `node tools/capture-report.mjs`，用支持 WebGL 2 的浏览器打开终端打印的本机网址。脚本会覆盖 `lab/fold/` 里的八张 WebP 图，完成后自动停止服务。
- 《错页馆》的报告和两幅图在 `lab/bindery.js`，直接读取原型的 `afterglance/bindery/plan.js`。用 `node afterglance/bindery/check.cjs` 检查可见三角面、改写期间转头、通路和楼梯。重拍室内图版使用 `node tools/capture-report.mjs bindery`，结果写到 `lab/bindery/`。
- 《移间》的报告在 `lab/rooms.js`，与原型共用 `afterglance/rooms/plan.js` 和 `map.js`。运行 `node afterglance/rooms/check.cjs` 可复查几何、视野、逐门试走和 32 个种子的三组对照。重拍使用 `node tools/capture-report.mjs rooms`，打开终端里的本地链接，输出到 `lab/rooms/`。
- 《无址》的报告在 `lab/home.js`，复用 `afterglance/home/` 中的生成和遮挡算法。运行 `node afterglance/home/check.cjs` 检查几何边界、门缝、互动、长距离行走及布置评分。运行 `node tools/capture-home.mjs` 并打开终端给出的本机网址，重拍 `lab/home/` 中的八张图并比较 WebGL 帧缓冲区中的像素。
- 综述正文和目录标题在 `lab/essay.js` 中。段落之间空一行，三级标题用 `###`，以 `@` 起头的单独一段对应 `lab/essay-figures.js` 中的图名。排版、搜索和阅读定位由 `lab/essay.css`、`lab/essay-reader.js` 负责。
- 专题笔记的图解、步骤和判断题在 `lab/guide.js`。场景由 `lab/atlas.js`、`lab/illustrations.js`、`lab/boards.js` 绘制，`lab/reader.js` 负责交互和原文。表格的导读问题在 `lab/methods.js` 中，按各章表格顺序排列。图卡的两幅示意图及图注在 `lab/cards.js` 中，顺序与 `lab/terms.js` 一致。
- 各实验通过 `define` 注册。参考 `lab/maps.js` 中的数据结构填写问题、参数、提示、讲解、伪代码和测验，使用 `build` 生成可回看的帧。新增脚本时在 `index.html` 的 `lab/app.js` 之前引入。术语在 `lab/terms.js` 中维护。
- 修改 `research/*.md` 后，用 Node.js 在项目根目录运行以下命令，刷新双击打开时使用的笔记副本，并校验内容与实验。生成的 `lab/notes.js` 跟网页一起保留。

```sh
node tools/build-notes.mjs
node tools/build-notes.mjs --check
node tools/test-lab.mjs
```

</details>

## 研究导读

**从一扇门开始读。** 《困在时间中的父亲》里，不同公寓的画按相同方式挂在墙上，人还能认出那个角落。《Layers of Fear》用声音和灯光引人转头，随后让人发现背后的房间已经改变。《Tea For God》要解决的则是另一道实在的问题：两个房间理应相连，门却对不上，怎样在有限的场地里生成一条走得通的路？这三份材料适合一起看，因为它们把“哪些东西让人认出原处”“何时让变化发生”“新空间如何接上旧空间”讲得很具体。[电影美术指导与导演访谈](https://www.thewrap.com/if-youre-confused-or-unsettled-by-the-father-you-can-thank-the-production-designer/) · [Bloober Team 开发者访谈](https://www.gamedeveloper.com/audio/terrifying-players-with-unstable-level-design-in-i-layers-of-fear-i-) · [《Tea For God》带图开发日志](https://void-room.itch.io/tea-for-god/devlog/76304/procedural-level-generation-using-impossible-spaces)

这里的**程序化内容生成**（procedural content generation，PCG）覆盖制作时的作者工具、开局生成器和游玩时持续变化的内容。随机抽样只是其中一道工序：房间可以按规则构造，从多个符合约束的解中选择，从历史事件推导，或由数据训练出的模型补全。同一游戏也可以用不同方法分别处理地形、物件、剧情和音效。[开放教材《Procedural Content Generation in Games》](https://www.pcgbook.com/)

## 按问题选读

| 我想知道…… | 中文章节 | 其中一组值得对照的材料 |
| --- | --- | --- |
| 玩家转过身时，什么可以变？ | [04　镜头外的变化与连续性](research/04-镜头外的变化与连续性.md) | 变化盲视实验、《Layers of Fear》、动态走廊、《8 番出口》、同题材的《Before I Forget》 |
| 从山脉到室内关卡，地图怎样长出来？ | [01　地图与关卡](research/01-地图与关卡.md) | 《异星工厂》的噪声场、《深岩银河》的手绘洞室、任务图与空间文法、WFC 分块补解 |
| 房间怎样像有人住过？家具怎样能用？ | [02　对象与场景](research/02-对象与场景.md) | 建筑形状文法、部件组合、家具相互支撑与净空、条件布局、生态散布、工业制作管线 |
| 怎样让前一次见面改变下一次相遇？ | [03　事件、角色、任务与叙事](research/03-事件与叙事.md) | 《Left 4 Dead》导演、《Wildermyth》事件选角、人物所相信的事实、倒叙与任务规划 |
| 除画面与剧情外，还能生成什么？ | [05　声音、动画、道具、规则与谜题](research/05-声音动画规则与谜题.md) | 《无人深空》的声音系统、程序动画、掉落与词缀、从解倒推谜面与排除捷径 |
| 新模型学会的是地图、动作轨迹，还是视角画面？ | [06　学习型生成与世界模型](research/06-学习型生成与世界模型.md) | 关卡语料、GAN、强化学习与条件扩散、LiveWorld 的视野外事件、M2R 的抽屉实验 |
| 论文里的“多样”“可玩”“连贯”是怎么测的？ | [07　怎样比较生成器](research/07-怎样比较生成器.md) | 表达范围、质量多样性、解的验证、真人体验、人机共同创作和开发者调查 |
| 想顺着真实代码看一次生成，从哪里进？ | [08　六个开源实现导读](research/08-开源实现导读.md) | Luanti、rot.js、WFC、MarkovJunior、《Cataclysm: DDA》、Tracery 的 Python 实现 |
| 为什么同一件事总出现？同一种子为什么也会变？ | [09　抽样、重复与种子](research/09-抽样重复与种子.md) | 洗牌袋、带权择一、不放回抽样、独立随机流、依赖于邻块和玩家历史的生成 |

## 第一轮精读的五份材料

| 顺序 | 打开后具体看哪里 | 带走的问题 |
| --- | --- | --- |
| 1 | [《困在时间中的父亲》美术访谈](https://www.thewrap.com/if-youre-confused-or-unsettled-by-the-father-you-can-thank-the-production-designer/)中同一走廊的两张照片、平面草图 | 只准保留三条线索，你会留下哪些，让观众仍认出这是同一处？ |
| 2 | [Suma 等，IEEE VR 2011](https://illusioneering.github.io/publication/suma-leveraging-2011/suma-leveraging-2011.pdf) 的图 2，依次看进门、看显示器、离开房间的四幅图 | 哪一步改变了几何？哪项任务让参与者恰好看向别处？ |
| 3 | [《Tea For God》开发日志](https://void-room.itch.io/tea-for-god/devlog/76304/procedural-level-generation-using-impossible-spaces)里红门和绿门的示意图 | 逻辑上相邻的两间房，实际为何需要插好几段走廊？ |
| 4 | [《Talk of the Town》原论文](https://expressiveintelligence.github.io/papers/ryanEtAl_TowardCharactersWhoObserveTellMisrememberLie.pdf)里观察、转述和记忆的表示 | 两个人对钥匙的下落讲出不同版本时，系统能否说清各自从何得知？ |
| 5 | [NVIDIA 等团队的 M2R 项目页](https://research.nvidia.com/labs/sil/projects/m2r/)的 *Reopened drawer* 与 *Moved object* 对照 | 抽屉里的物品再次出现，演示验证了外观的哪些性质？要证明那把钥匙还能开门，还应看到什么？ |

偏重算法的读法，是把第 1 章末段的**局部补解**与第 8 章的 **WFC 源码**连起来，再翻第 7 章看**全局可解性**。偏重故事的读法，是从第 3 章的**角色信念**和**叙述次序**读起，再看第 4 章怎样把同一时刻的房间表现出来。一条路线始终追问“哪些自由度可以重新求解”，另一条追问“上一幕留下了哪些事实”。

## 检索范围与继续阅读

本轮整理于 2026 年 11 月 30 日至 12 月 1 日，共九个专题，收录 190 个不同的外部资料链接。同一作品的论文、演示和源码可能各占一个链接。范围横跨商业游戏开发者复盘、GDC 和日本 CEDEC 讲座、作者开放的源码、会议论文与近期预印本。地区线索包括中国游戏团队与研究机构、日本制作团队、欧洲与北美的独立和大型工作室、巴西 SBGames 的生成器研究，以及南非开普敦大学的作者工具研究。正文说明来源能证实哪一部分。写到某款游戏时，尽量给出开发者本人对实现的说明。论文的实验环境、工业演示的运行条件与章节里的公寓例题各自标明。

这是一轮按问题取样的跨地区调研。公开材料偏向发表过技术细节的团队，商业引擎内部系统、非英语地方会议和未公开算法仍有覆盖空白。部分 GDC 页面提供讲座概要，部分论文提供预印本。相应段落按可见材料撰写。源码导读依据公开代码，本轮未运行或复现论文实验。下一轮可以沿这些具体线索扩展：

| 方向 | 可复用的检索词 | 已有起点 |
| --- | --- | --- |
| 镜头外改变和局部再生成 | `change blindness redirection`、`dynamic layout generation`、`modifying in blocks`、`out-of-sight dynamics` | [Flexible Spaces](https://illusioneering.cs.umn.edu/papers/vasylevska-vr2013.pdf) · [LiveWorld](https://arxiv.org/abs/2603.07145) |
| 事件生成与身份延续 | `storylets`、`drama management`、`character beliefs`、`story sifting`、`narrative planning` | [PCG Workshop 跨年论文库](https://www.pcgworkshop.com/database.php) · [开放教材第 7 章入口](https://www.pcgbook.com/) |
| 非英语生产资料 | 日文 `自動生成`、`プロシージャル`、`レベルデザイン`。中文“程序化场景管线”“开放世界地形生成”。葡文 `geração procedural de conteúdo` | [HAL 研究所 CEDEC 讲座](https://cedil.cesa.or.jp/cedil_sessions/view/2569) · [西山居 GDC 讲义](https://media.gdcvault.com/gdc2026/Slides/Wenya_He_Mastering_Massive_Worldbuilding.pdf) · [巴西 SBGames 论文](https://sol.sbc.org.br/index.php/sbgames/article/download/32327/32124/) |
| 还值得单独做专题的内容 | `procedural languages`、`procedural economies`、`settlement history generation`、`procedural animation retargeting`、`multi-agent world consistency` | [历届 PCG Workshop](https://www.pcgworkshop.com/archive.php) · [生成内容多层协作研究](https://antoniosliapis.com/articles/orchestration.php) |

第一轮建议从第 4 章进入，再选一个你最在意的问题读深：**同一个地方如何认出、同一件东西如何留下、同一段往事如何出现不同版本。** 三个问题会分别把你带向空间生成、对象持久性和叙事生成。
