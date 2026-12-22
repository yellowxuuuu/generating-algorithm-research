"use strict";
const foldReport=(()=>{
  const foldItems=[
    ["view","同一机位，两个方向"],
    ["field","一列空间能有几层"],
    ["mesh","零点怎样连成三角面"],
    ["guard","保护视野和脚下"],
    ["stroke","一帧里发生了什么"],
    ["test","如何复现与验证"]
  ];
  const comparison=folder=>`<figure class="fold-plate">
        <div class="fold-wipe">
          <img width="1440" height="810" id="fold-after" src="lab/${folder}/back-44.webp" alt="同机位更新后的画面">
          <img width="1440" height="810" id="fold-before" src="lab/${folder}/back-0.webp" alt="同机位更新前的画面">
          <span class="fold-tag">更新前</span><span class="fold-tag">更新后</span>
          <i aria-hidden="true"><b>‹　›</b></i>
          <input type="range" min="0" max="100" value="49" id="fold-split" aria-label="左右拖动，调整更新前的画面占比">
        </div>
        <div class="fold-toolbar">
          <div role="group" aria-label="观察方向"><button type="button" data-plate="back" aria-pressed="true">${folder==="wing"?"整座书架":folder==="home"?"自由视角":"身后"}</button><button type="button" data-plate="front" aria-pressed="false">${folder==="home"||folder==="wing"?"玩家视角":"正前方"}</button></div>
          <label><input id="fold-wire" type="checkbox">显示线框</label>
        </div>
        <figcaption><b>图 1</b>　拖动白线对齐同一处轮廓。<span id="fold-note" aria-live="polite"></span></figcaption>
      </figure>`;
  const game='<a href="afterglance/index.html" target="_blank" rel="noopener">进入《折界》 ↗</a>';
  const source=(file,name=file)=>`<a href="afterglance/${file}" target="_blank" rel="noopener">${name}</a>`;
  const range=(id,label,min,max,value,step=1)=>`<label class="fold-range">
    <span>${label}</span><input id="${id}" type="range" min="${min}" max="${max}" value="${value}" step="${step}">
    <output for="${id}" id="${id}-value"></output></label>`;
  const head=(n,text)=>`<h2 tabindex="-1"><span>0${n}</span>${text}</h2>`;
  const markup=()=>`<article class="essay fold-report" aria-label="折界实验报告">
    <section id="fold-view">
      <div class="fold-kicker"><span>《折界》　/　Three.js 实验报告</span>${game}</div>
      <h1 tabindex="-1">转身时，墙是怎样长出来的？</h1>
      <p class="fold-lead">记住左边的蓝色拱脚。站在原地，朝反方向看两秒，再转回来。拱脚退到了远处，原先被它挡住的地方，露出一条路。</p>

      ${comparison("fold")}
      <h3>这次实验想保住什么？</h3>
      <p>在<a href="#lab/turn">回头时的房间</a>里，程序可以决定换哪件家具。玩得久了，你也会猜到墙上有画、中央有桌子。于是我们把问题缩小到一座拱门。假如画面只剩拱门的左半边，右半边能否逐渐变成坡道，左边的亮纹还严丝合缝？</p>
      <p>把<strong>允许改写的位置</strong>和<strong>改写后长什么样</strong>分开计算。相机和身体先划出需要保留的空间，生成器给附近每个位置提出新数值。只要一笔改动可能牵动眼前的三角面，就保留旧值。这样，同一座拱门可以一半保留、一半重建。</p>
      <p class="fold-method">图 1 用游戏的渲染器固定机位和种子 <code>0x2dc5af</code>，镜头始终朝前计算 44 次更新，每次 0.051 秒。身后两张图只在取样时将镜头旋转 180°。切换观察方向可以检查同一段时间里的另一侧。</p>
    </section>

    <section id="fold-field">
      ${head(2,"用一个数描述一处空间")}
      <p>想象把楼从中间切开，沿竖线从地下往上走。你会依次穿过石头、空气、夹层、空气和屋顶。给每个位置写一个数 <code>F(x, y, z)</code>，正值表示空气，负值表示实体，<strong>零值连起来的面就是两者的边界</strong>。这组数叫标量场。</p>
      <figure class="fold-diagram">
        <figcaption><b>图 2</b>　沿着橙线从下往上数，每两个交点夹着一段空气。</figcaption>
        <svg viewBox="0 0 768 440" role="img" id="fold-profile"></svg>
        <div class="fold-key"><span style="--key:#163047">实体</span><span style="--key:#aadfdc">空气</span><span style="--key:#d55a1f">选中列</span><span>每大格 1 m</span></div>
        ${range("fold-column","移动取样线",0,96,67)}
        <div class="fold-result" id="fold-layers" role="status"></div>
      </figure>
      <p>这幅剖面取自图 1 更新前的空间，固定 <code>x = 5 m</code>，横向沿 z 轴，竖向是高度。把取样线放在 <code>z = −4.75 m</code>，能读到三段空气。只记录一个地面高度会丢掉上方两层。保留整列数值，桥面和桥底就能各有自己的轮廓。</p>
      <h3>从一间空屋算到拱顶</h3>
      <p>先做个能心算的版本。地板高 0 米，屋顶高 4 米，取 <code>F = min(y, 4 − y)</code>。在 1 米处得到 +1，越过屋顶到 5 米处得到 −1。取较小值，意味着脚下和头顶两个条件要同时通过。</p>
      <p>再加一根半径 1 米的柱子。算出到柱轴的水平距离减去半径，柱心是 −1，柱外是正值。把这个数和原来的 F 再取一次较小值，空气里便留下了一根柱子。沿墙开洞时，给洞内正值，用较大值把那部分空气加回来。</p>
      <pre><code>slab = min(y - floor, roof - y)
pier = hypot(x - cx, z - cz) - radius
room = min(slab, pier)
F    = min(slab, max(room, tunnel))</code></pre>
      <p>原型把直线坐标弯成波浪，让柱宽、倾斜、楼板高度和开口随位置变化，再用平滑的最小值把交界磨圆。相邻采样点共享这些函数，形状就能连续跨过许多格子。<strong>25 厘米是测量间距，房间的尺度由函数决定。</strong></p>
      <details><summary>读源码时，怎样认出圆角和开洞？</summary>
        <p>在 ${source("field.js","field.js 的 Recipe.column")} 中找 <code>up</code>、<code>down</code>、<code>pier</code> 和 <code>vault</code>。令 <code>h = max(0, r − |a − b|)</code>，平滑最小值为 <code>min(a,b) − h²/(4r)</code>。两个输入相差至少 r 时，结果就等于较小值。两者越接近，修正越明显。</p>
        <p><code>−smoothMin(−a, −b, r)</code> 是平滑最大值。沿着 <code>ribs</code> 读下去，能看到先添入肋骨和挑台，再用拱形空间开洞，最后用地面和屋顶收住边界。混合与弯曲改变了数值的尺度，F 的绝对值只能粗略提示离墙远近。</p>
      </details>
    </section>

    <section id="fold-mesh">
      ${head(3,"从八个角找到一个顶点")}
      <p>把相邻的八个采样点看作一个小立方体。八角全在同一侧，就跳过。遇到正负混合的单元，逐条检查 12 条棱。若 A 端为 −0.20，B 端为 +0.60，从 A 走到 B 的四分之一处，插值得到的值刚好是零。</p>
      <figure class="fold-diagram">
        <figcaption><b>图 3</b>　改变 B，观察橙色交点和蓝色顶点。第二幅图沿一条过零的棱看过去，虚线分隔四个单元。</figcaption>
        <div class="fold-cells">
          <svg id="fold-cell" viewBox="0 0 320 265" role="img" aria-label="单元的八个角、异号棱交点与交点平均位置"></svg>
          <svg viewBox="0 0 320 265" role="img" aria-label="四个单元围住一条异号棱，连接各自的蓝点并沿较短的对角线剖分">${foldFigures.quad()}</svg>
        </div>
        <div class="fold-key"><span style="--key:#203850">实体侧</span><span style="--key:#108574">空气侧</span><span style="--key:#e57931">交点</span><span style="--key:#325be4">单元顶点</span></div>
        ${range("fold-b","B 端数值",-.6,1,.6,.05)}
        <div class="fold-result" id="fold-cut" role="status"></div>
      </figure>
      <p>沿棱走到比例 t 时，场值为 <code>a + t(b − a)</code>。让它等于零，得到 <strong>t = a / (a − b)</strong>。把同一单元的交点坐标分别求平均，就得到蓝点。把 B 拖到负数，AB 上的交点消失，相邻棱也要重新检查。</p>
      <p>接着换个角度，沿一条异号棱望过去。周围恰好有四个单元，每个贡献一个蓝点。按环绕次序连成四边形，挑较短的对角线切成两片。这就是原型使用的 <strong>Surface Nets</strong>。改变正负分布会让整组面产生或消失，移动交点还会改变旧面的形状。</p>
      <p>图里画的是平均位置。${source("surface.js","surface.js 的 triangulate")} 还根据八角的场值差估算表面朝向，给蓝点加一点沿表面的偏移。偏移由世界坐标和材质值决定，越靠近单元边缘，幅度越小。重建同一片未改动的墙时，细碎的三角形会回到原位。</p>
    </section>

    <section id="fold-guard">
      ${head(4,"画面边缘还要多留一圈")}
      <p>回到那座拱门。画面外的一个采样点，最多被八个立方体共用。它一变，八个蓝点都有可能移动。再沿着图 3 的对角线走一步，受影响的三角面甚至能伸进画面。<strong>决定能不能写入时，要检查一个点能影响到的整片范围。</strong></p>
      <p>相机前方的空间像削去尖端的四棱锥，叫视锥。下面把它从中间剖开，蓝色扇区是镜头覆盖的范围。橙点和蓝色边界之间留出的空隙，就是给三角面的余量。</p>
      <figure class="fold-diagram">
        <figcaption><b>图 4</b>　侧面看一次改写。相机在中央，朝右看。先低头，再勾选上一帧，观察头顶的橙点。</figcaption>
        <svg viewBox="0 0 768 440" id="fold-guard-map" role="img"></svg>
        <div class="fold-key">
          <span style="--key:#3264ea">当前视野</span><span style="--key:#8960ed">上一帧</span><span style="--key:#17987b">身体与脚下</span>
          <span style="--key:#ee8337">写入点</span><span class="fold-dash">原轮廓</span>
        </div>
        ${range("fold-angle","镜头俯仰",-75,75,-20)}
        ${range("fold-force","改写强度",0,100,95)}
        <label class="fold-prior"><input type="checkbox" id="fold-previous">同时保护上一帧（仰视 38°）</label>
        <div class="fold-result" id="fold-count" role="status"></div>
      </figure>
      <p>把强度拖到零，记下旧轮廓，再慢慢推高。每个橙点都写入了新数值，只有一部分点换了正负号。注意脚下的绿色框。即使镜头仰到最高，承重的那块地面仍然保留。低头时，同一列更高处的拱顶可以变化。</p>
      <p class="fold-method">图 4 是单笔教学剖面。它从图 1 的初始场和第一组候选参数出发，取 <code>x = 0</code> 的切面，把笔刷固定在眼睛上方，横向半径 9 米。每次调节都从同一个初始场重算。游戏始终同时保护当前帧和上一帧。</p>
      <h3>怎样把“看得到”写成判定？</h3>
      <p>在 Three.js 中，将相机的投影矩阵乘以视图矩阵，交给 <code>Frustum.setFromProjectionMatrix</code>，就能取出左、右、上、下、近、远六个平面。每个平面有一个朝内的单位法向量 n 和一个常数 c。对位置 p 计算带符号距离 <code>d = n · p + c</code>。六个 d 都大于等于零，这个点就在视锥里，连被墙遮住的部分也受保护。</p>
      <p>再给每个平面向外加一圈余量。只要有一个平面能把这个点连同它影响的三角面都隔到外面，这一帧才放行。对上一帧再做一遍，两次都放行，才有机会落笔。<strong>视锥裁定采样点的写入权限，跨边界的三角面保持完整。</strong></p>
      <details><summary>算一次安全余量，为什么要留到 58.5 厘米？</summary>
        <p>采样间距 H 为 0.25 米。一个点直接影响相邻单元的顶点。围绕一条棱生成四边形时，另外几个顶点至多再向垂直于这条棱的两个轴各伸一格。最远影响范围在三个轴上分别为 2H、2H、1H，短轴取决于棱的方向。</p>
        <p>把这个范围投影到平面法向量上。令 a、b、c 为单位法向量三个分量的绝对值，把 1H 分给最小的分量，得到最保守的上界。原型另加 0.085 米。</p>
        <pre><code>margin = H × (2 × (a + b + c) − min(a, b, c)) + 0.085
outside = max(0, −minₖ(dₖ + marginₖ))</code></pre>
        <p>平面正对坐标轴时，代入 (1, 0, 0)，得到 0.585 米。沿对角方向的平面需要更宽的余量。这个推导依赖每个蓝点都留在自己的单元里，扩大顶点偏移时要重新检查这个前提。</p>
        <p>拿这个平面试算。某点只越过它 0.40 米，补上余量后是 +0.185 米，仍然受保护。越过 0.70 米，补上余量后是 −0.115 米，就能通过这一帧的检查。下一步还得检查上一帧和身体位置。</p>
      </details>
    </section>

    <section id="fold-stroke">
      ${head(5,"把这一笔放回游戏循环")}
      <p>逐点掷骰子会让墙面布满碎洞。《折界》先用一个种子算出一整套相互连贯的候选形状，连续约 2.7 到 4.06 秒沿用它。每次只在一个椭球里混入候选值。每三笔有一笔落向玩家身后附近，另外两笔沿螺旋分散到周围，偶尔抬高到拱顶。</p>
      <figure class="fold-flow">
        <figcaption><b>图 5</b>　发生改写的一帧。沿着函数名可以走完一遍源码。</figcaption>
        <ol>
          <li><b>移动</b><span>找落脚面，更新相机</span><code>walk → move</code></li>
          <li><b>保护</b><span>保存旧视锥，计算新视锥</span><code>update → guard</code></li>
          <li><b>改写</b><span>混合场值和材质参数</span><code>stroke → column</code></li>
          <li><b>重建</b><span>连同相邻受影响区域一起换面</span><code>triangulate → commit</code></li>
          <li><b>绘制</b><span>提交完整网格，计算画面明暗</span><code>Stone.display</code></li>
        </ol>
      </figure>
      <h3>写入时怎样避免一条硬缝？</h3>
      <p>把笔刷边缘、视锥边缘、身体边缘各自的距离换成 0 到 1 之间的权重，再乘起来。任何一项为零，原值就留在原处。越往允许改写的区域深处走，新形状的权重越大。下面保留了 <code>stroke</code> 的计算顺序。</p>
      <pre><code>distance = min(outside(now, p), outside(previous, p))
if distance &lt;= 0 or away &lt;= 0: continue
w = ramp(fraction × 1.68) × ramp(distance × 0.83)
w = w × ramp(away / 0.99) × force
if w &lt; 0.001: continue
field[p]  += w × (goal[p]  − field[p])
matter[p] += w × (paint[p] − matter[p])</code></pre>
      <p><code>fraction</code> 从椭球中心的 1 降到边缘的 0，<code>away</code> 衡量离开身体保护区的程度。<code>ramp</code> 把输入限制到 0～1，再算 <code>t²(3 − 2t)</code>，让两端的斜率平缓下来。</p>
      <p>试着手算一笔。旧值 −0.4，候选 +0.6，权重 0.25。第一笔得到 −0.15，位置仍在实体里。第二笔沿用同一候选与权重，就得到 +0.0375。<strong>连续的数值变化，也能让墙上长出一个洞。</strong></p>
      <h3>哪些地方还会泄露变化？</h3>
      <p><strong>接缝。</strong>游戏在玩家周围保留约 56 × 56 米的水平区域，每列有 56 个高度样本。4 米一块方便更新显存。若边界附近的采样点变了，相邻块也可能负责画那条棱的面，所以要向外多查一格，在绘制前把受影响的块一起重建。玩家持续移动时，缓存按 4 米平移，新数据在远雾里补上。</p>
      <p><strong>脚感。</strong>${source("surface.js","foot")} 找到脚下朝上的三角形，用脚点在三角形内的相对位置插出高度。侧面净空则在身体中轴和周围八个方向查询标量场。这样，脚踩的高度和画出的坡面有同一个来源。</p>
      <p><strong>光影。</strong>身后的柱子改了形状，它投到眼前的影子也可能跟着动。${source("stone.js")} 把明暗和亮纹绑定到位置、法线及材质参数，接触暗部和辉光从当前画面的深度与颜色计算。这样的光照让视野外的重建对眼前画面的影响更可控。</p>
      <p>程序保留了上一帧视锥、旧场、随机序列和当前候选。即使两次看到的画面一样，背后仍可能有不同的历史。这里借用了“以观察约束下一步”的设计思路，实际运行的是有记忆的程序化生成器。</p>
    </section>

    <section id="fold-test">
      ${head(6,"怎样证明眼前稳定，身后在变？")}
      <p>只对比两张正面图，有一种程序也能轻松通过测试，就是把整个世界冻结。实验需要两条独立的证据，<strong>视野内保持一致，视野外确实在重建</strong>。下面是这版原型一次固定种子回归测试的记录。</p>
      <dl class="fold-numbers">
        <div><dt>635,940</dt><dd>累计逐字节相同的三角面记录</dd></div>
        <div><dt>357</dt><dd>累计检测到分块索引数变化的次数</dd></div>
      </dl>
      <p>测试用四组宽高比和俯仰方向，各更新 44 次，再做 180° 转身。只要一个三角形无法被某个视锥平面整体排除，就把它列入比较。顶点编号可能重排，于是按绘制顺序展开每个三角形的三个顶点，各比对位置 3 个数、法线 3 个数和材质 1 个数，一共 21 个浮点数。</p>
      <p>第一项是多轮快照累计值，同一个三角面可以被多次比较。第二项按每轮发生变化的分块计数，同一块也能重复计入。测试还确认，某些分块的总面数变了，其中落在视野里的面却保持原样。图 1 则单独核对了图像文件，正前方两次输出的实景和线框分别完全相同。</p>
      <h3>自己做一遍</h3>
      <ol class="fold-steps">
        <li>${game}，单击画面控制视角，用 WASD 移动，V 切换线框，Esc 释放鼠标。找一处拱脚，先停在原地盯住它，再转身等三秒，回头检查开口和地面。</li>
        <li>回到<a href="#report/guard">图 4</a>，将俯仰调到 38°，来回勾选上一帧。两帧完全重合，写入数应保持不变。再调到 −20° 重试，观察上方有多少点受到保护。</li>
        <li>在项目根目录运行下面的命令，核对两项计数。接着读 ${source("check-surface.cjs","check-surface.cjs")} 的 <code>snapshot</code> 和 <code>same</code>，看看测试怎样识别跨越画面边缘的面。</li>
      </ol>
      <pre><code>node afterglance/check-surface.cjs</code></pre>
      <p><strong>验证范围。</strong>这些检查覆盖给定的机位、转身、落脚、滚动缓存和七组出生种子。狭窄裂缝可能小于采样间距，侧向碰撞依赖有限探针，局部生成还可能留下死路。全图连通性和玩家能否察觉变化需要另做测试。</p>
      <details><summary>动手复刻，从哪段代码开始？</summary>
        <p>先在 ${source("field.js")} 里追踪一列输出。用 <code>min(y, 4 − y)</code> 练习找两个零点，再添一层薄板，检查能否找出四个。接着在 ${source("surface.js")} 看 <code>triangulate</code> 的 <code>quad</code> 如何选择对角线。</p>
        <p>最后按 ${source("walk.js")} 中 <code>draw</code> 的顺序串起移动、改写、绘制。在副本中把 <code>stroke</code> 的强度设为零，预测哪一项测试会先报错，再运行检查。恢复强度，确认两项都通过。</p>
      </details>
      <footer><a href="#notes/4">接着读「镜头外的变化与连续性」</a><a href="#report">回到对照图 ↑</a></footer>
    </section>
  </article>`;

  const series=[
    {folder:"fold",name:"折界",topic:"曲面",items:foldItems,markup,draw:figures},
    {folder:"bindery",name:"错页馆",topic:"室内",...binderyReport},
    {folder:"rooms",name:"移间",topic:"约束",...roomsReport},
    {folder:"home",name:"无址",topic:"遮挡",...homeReport},
    {folder:"wing",name:"归燕",topic:"部件",...wingReport}
  ];
  let active=0,current=series[0],items=foldItems;
  const find=id=>series.find(s=>s.items.some(([key])=>key===id))||series[0];
  const url=i=>i||current!==series[0]?"#report/"+items[i][0]:"#report";
  function directory(query){
    const results=[];
    items.forEach(([id,title],i)=>{
      const content=$("fold-"+id).textContent.replace(/\s+/g," ");
      const hit=content.toLowerCase().indexOf(query),heading=title.includes(query);
      if(hit<0&&!heading)return;
      const sample=!heading&&query?`<small>${html(content.slice(Math.max(0,hit-8),hit+query.length+16))}</small>`:"";
      results.push(`<a href="${url(i)}" data-fold-section="${i}" ${i===active?'aria-current="location"':""}><span>0${i+1}</span><span>${title}${sample}</span></a>`);
    });
    return `<div class="essay-links">${results.join("")||'<p class="empty">试试“视锥”或“交点”。</p>'}</div>`;
  }
  function jump(id){
    active=Math.max(0,items.findIndex(item=>item[0]===id));
    const section=$("fold-"+items[active][0]);
    if(active)section.scrollIntoView({block:"start"});
    else window.scrollTo(0,0);
    section.querySelector("h1,h2").focus({preventScroll:true});
  }
  function plate(){
    const wipe=$("fold-split"),wire=$("fold-wire"),buttons=main.querySelectorAll("[data-plate]");
    const before=$("fold-before"),after=$("fold-after");
    if(current.folder==="rooms")wipe.value=32;
    let view="back";
    function split(){
      wipe.parentElement.style.setProperty("--split",wipe.value+"%");
      const labels=wipe.parentElement.querySelectorAll(".fold-tag");
      labels[0].hidden=wipe.value<22;
      labels[1].hidden=wipe.value>78;
      wipe.setAttribute("aria-valuetext","左侧为更新前，占 "+wipe.value+"%");
    }
    function update(){
      buttons.forEach(b=>b.setAttribute("aria-pressed",b.dataset.plate===view));
      const suffix=(wire.checked?"-wire":"")+".webp";
      const folder="lab/"+current.folder+"/";
      before.src=folder+view+"-0"+suffix;
      after.src=folder+view+"-44"+suffix;
      const type=wire.checked?"线框":"实景",back=view==="back";
      if(current.folder==="wing"){
        before.alt=type+"，更新前，"+(back?"信封两边是几排书，底层放着小钟。":"右边靠近画面边缘的书脊，左边的灯和书桌。");
        after.alt=type+"，更新后，"+(back?"书架里重新排了书、钟和花瓶。":"右边的书脊、左边的灯和书桌保持原样。");
        $("fold-note").textContent=back?"先看信封两侧，再看下方两层。切回玩家视角，看看哪些书还在眼前。":"两张"+type+"图逐字节相同。右侧那排书挡在画面边缘，旁边的格子已经换过了。";
        return;
      }
      if(current.folder==="home"){
        before.alt=type+"，更新前，"+(back?"沙发、茶几和单人椅围成客厅。":"木门左侧的抽屉柜和右侧的书架。");
        after.alt=type+"，更新后，"+(back?"水槽、炉灶和小推车出现在同一间房。":"抽屉柜、书架、门外的餐桌都留在原位。");
        $("fold-note").textContent=back?"从一侧拉到另一侧，看沙发沿墙的位置。再对照玩家视角。":"这两张"+type+"图逐字节相同。仔细看门框内侧和远处的餐桌。";
        return;
      }
      if(current.folder==="rooms"){
        before.alt=type+"，更新前，"+(back?"左侧是门洞，正对一面实墙。":"吊灯下的门框与窗边长椅。");
        after.alt=type+"，更新后，"+(back?"左侧封上，正对远窗的新通道打开。":"吊灯、门框与长椅留在原位。");
        $("fold-note").textContent=back?"左边的出口封上了。沿着吊灯往下看，新门的另一头能看到树。":"正前方的"+type+"文件前后逐字节相同。留意门楣的格栅和窗边的长椅。";
        return;
      }
      if(current.folder==="bindery"){
        before.alt=type+"，更新前，"+(back?"门楣上有高窗，门外露出另一排书架。":"窗边的长桌和右侧楼梯。");
        after.alt=type+"，更新后，"+(back?"书架与跨廊改变了门口的形状。":"长桌和楼梯保持原样。");
        $("fold-note").textContent=back?"沿门楣往上看，比较窗格和栏杆的位置。切换到正前方，核对台阶。":"正前方的"+type+"文件前后逐字节一致。";
        return;
      }
      before.alt=type+"，更新前，"+(back?"带蓝色亮纹的拱脚在左侧近处。":"明亮穹顶下，两侧有柱子。");
      after.alt=type+"，更新后，"+(back?"左侧空间打开，通路向远处延伸。":"穹顶和两侧柱子保持原样。");
      $("fold-note").textContent=back?(wire.checked?"沿拱脚往上看，连成顶棚的三角形也换了。":"留意左边的拱脚和右边的亮纹，再切到正前方。"):"正前方两次输出的"+type+"文件逐字节相同。白线滑过时，柱子边缘始终接得上。";
    }
    buttons.forEach(b=>b.onclick=()=>{view=b.dataset.plate;update();});
    wire.onchange=update;wipe.oninput=split;
    split();update();
  }
  function figures(){
    const drawColumn=foldFigures.profile($("fold-profile"),$("fold-layers"));
    const drawBrush=foldFigures.guardDemo($("fold-guard-map"),$("fold-count"));
    const redraw=()=>drawBrush(+$("fold-angle").value,$("fold-previous").checked,$("fold-force").value/100);
    const drawCell=b=>{
      const {svg,cuts,t}=foldFigures.cell(b);
      $("fold-cell").innerHTML=svg;
      const note=t===null?(b===0?"B 恰好在零点，程序把零归入实体侧。":"A 和 B 都在实体侧，AB 上没有交点。"):
        `t = ${t.toFixed(3)}，交点离 A 端 ${(t*25).toFixed(2)} cm。`;
      $("fold-cut").textContent=note+`本单元共有 ${cuts.length} 条棱跨越两侧。`;
    };
    function slider(id,format,draw){
      const input=$("fold-"+id);
      input.oninput=()=>{
        const v=+input.value;
        input.style.setProperty("--fill",100*(v-input.min)/(input.max-input.min)+"%");
        $(input.id+"-value").textContent=format(v);
        input.setAttribute("aria-valuetext",format(v));
        draw(v);
      };
      input.oninput();
    }
    slider("column",v=>"z = "+foldFigures.zAt(v).toFixed(2)+" m",drawColumn);
    slider("b",v=>(v>0?"+":"")+v.toFixed(2),drawCell);
    slider("angle",v=>v+"°",redraw);
    slider("force",v=>v+"%",redraw);
    $("fold-previous").onchange=redraw;
  }
  function read(id){
    current=find(id);
    items=current.items;
    main.innerHTML=`<nav class="report-series" aria-label="切换实验报告">
      ${series.map((s,i)=>`<a href="#report${i?"/"+s.items[0][0]:""}" ${current===s?'aria-current="page"':""}><b>0${i+1} </b>${s.name}<span> · ${s.topic}</span></a>`).join("")}</nav>`+
      current.markup(comparison(current.folder));
    plate();
    current.draw();
    jump(id);
    const sections=items.map(([key])=>$("fold-"+key)),bar=document.querySelector(".topbar");
    function track(){
      if(search.value.trim())return;
      const y=bar.offsetHeight+60;
      let index=0;
      sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<=y)index=i;});
      if(index===active)return;
      active=index;
      const link=$("chapters").querySelector(`[data-fold-section="${index}"]`);
      $("chapters").querySelector("[aria-current]")?.removeAttribute("aria-current");
      link?.setAttribute("aria-current","location");
    }
    window.addEventListener("scroll",track,{passive:true});
    return ()=>window.removeEventListener("scroll",track);
  }
  return {read,jump,directory,items:foldItems,series,markup,comparison,same:id=>current===find(id),
    title:()=>"《"+current.name+"》实验报告"};
})();
