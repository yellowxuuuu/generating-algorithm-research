"use strict";
const wingReport=(()=>{
  const items=[
    ["wing","画面边缘的半排书"],
    ["pieces","书格怎样保留记忆"],
    ["nearby","给近处更多机会"],
    ["letters","玩家怎样发现规则"],
    ["pixels","在两个机位验证"]
  ];
  const link=(path,name)=>`<a href="afterglance/wing/${path}" target="_blank" rel="noopener">${name}</a>`;
  const split="index.html?seed=12&split&fly&pause&tries=0&details=6";
  const heading=(n,name)=>`<h2 tabindex="-1"><span>0${n}</span>${name}</h2>`;
  const markup=plate=>`<article class="essay fold-report home-report" aria-label="归燕实验报告">
    <section id="fold-wing">
      <div class="fold-kicker"><span>《归燕》　/　近处的变化</span>${link(split,"观察书架")}${link("index.html?seed=12","进入游戏 ↗")}</div>
      <h1 tabindex="-1">只看见半排书，另一半能换吗？</h1>
      <p class="fold-lead">盯住信封左上方的蓝色书脊。拖过白线，右边的白瓷瓶变成了一座小钟。把机位切到「玩家视角」，会发现书架的左半边一直留在画面里。</p>
      ${plate}
      <p>${link(split,"打开书架观察台")}，按一次 <kbd>N</kbd>。橙框标出旧物占过的位置，新物会亮起青光。右上角的小窗就是玩家的眼睛。连按几次，再按 <kbd>C</kbd> 回到玩家的位置，向右转。触屏上双击右下角单步，双击左下角切换机位。</p>
      <p class="fold-method">图 1 用种子 12、16∶9 画幅、固定相机拍摄。连续运行 8 轮，每轮最多换 6 个小部件，关闭大件变化，暂停纸燕引导的动画时钟。每轮恰好有一格落在这座书架上。观察相机只负责拍照。</p>
    </section>
    <section id="fold-pieces">
      ${heading(2,"让每格书各自记住上一次的样子")}
      <p><a href="#report/home">《无址》</a>给整座书架画一个保护盒。哪怕镜头只扫到最左边的一本书，十五格陈设也会一起留下。现在保留木框和层板，给每一格里的陈设单独分配一个名字、一段顶点和一份随机数种子。</p>
      <figure class="fold-diagram home-demo">
        <figcaption><b>图 2</b>　先向左转，再把头抬高。看看底层和右列何时能同时变化。</figcaption>
        <svg id="wing-bays" role="img" viewBox="0 0 560 330" aria-label="十五格书架的视锥保护状态和候选计数"></svg>
        <div class="fold-key"><span style="--key:#255798">当前画面保护</span><span style="--key:#8c6acd">上一帧保留</span><span style="--key:#c96826">允许重排</span></div>
        <label class="fold-range">向左转<input id="wing-yaw" type="range" min="0" max="88" value="49"><output for="wing-yaw" id="wing-y"></output></label>
        <label class="fold-range">抬头低头<input id="wing-pitch" type="range" min="-70" max="70" value="0"><output for="wing-pitch" id="wing-p"></output></label>
        <label class="fold-prior"><input id="wing-prev" type="checkbox">上一帧正对书架、低头 20°</label>
        <div class="fold-result" role="status" id="wing-summary"></div>
      </figure>
      <p>图 2 把普通书架简化成 3 列、5 层。程序给每格放一摞矮书，再试放一排高书。用游戏本身的 ${link("sight.js","视锥判定")} 同时检查两组范围。勾上上一帧，会有些格子多等一帧。游戏里的每格书、每枝花、每份茶具和每块绗缝各用自身的顶点计算范围。</p>
      <pre><code>新书格 = 生成(家具种子, 格子名, 新随机数)
检查范围 = [旧书格的顶点包围盒, 新书格的顶点包围盒]
对当前帧与上一帧逐一检查
    每个盒子都要在画面外，或被稳定实体完全遮挡
通过后，保存这一格的新随机数</code></pre>
      <p>只检查旧书格会漏掉一个典型情况。原先的矮书藏在画面下方，新瓶颈却刚好伸进画面。只检查新书格又会漏掉眼前突然消失的旧瓶颈。盒子跨过边缘时，程序沿最长轴细分，最多再切三次，逐块检查遮挡。任意一小块存疑，就留下整件部件。</p>
      <p>在 ${link("craft.js","craft.js")} 里找 <code>part</code>。一格里多画五本书会多消耗一串随机数。为每格单独起一串数，才能让紧挨着的钟表留住原先的指针角度。提交时整件家具重新合成一次网格，其他部件逐个复用自己的种子，整件家具仍然只交给显卡画一次。</p>
      <p class="fold-method">这里的边界沿着建模时定义的部件走。一张床的被面分成 30 块，花瓶里有 7 枝，普通书架有 15 格。同格的几本书一起生成。要研究一张连续曲面怎样被切到三角面，可以对照<a href="#report/mesh">《折界》的做法</a>。</p>
    </section>
    <section id="fold-nearby">
      ${heading(3,"站在自己房间里，为什么总是隔壁在变？")}
      <p>旧版先在附近几间房里抽一间，再尝试搬动家具。当前房间有最多东西正在眼前，隔壁隔着整面墙，更容易通过检查。一次成功就结束这一轮，站在原地的人就很容易错过所有变化。</p>
      <figure class="room-study">
        <table><thead><tr><th>同样站定 800 轮</th><th>成功变化</th><th>在本房</th><th>两米内</th></tr></thead>
        <tbody><tr><th>无址 · 大件</th><td>793</td><td>79</td><td>39</td></tr>
        <tr><th>归燕 · 大件</th><td>777</td><td>346</td><td>98</td></tr>
        <tr><th>归燕 · 部件</th><td>2,400</td><td>1,921</td><td>932</td></tr></tbody></table>
        <figcaption><b>图 3</b>　种子 0 到 9 各 80 轮，复用同一组出生点和水平朝向，关闭任务。大件按成功提案计次，距离取被替换对象的最近处。部件按成功替换的一格或一枝计数。后两列可重叠。</figcaption>
      </figure>
      <p>现在每次大件尝试有 53% 的机会直接选中当前房间，剩余机会按原来规则抽。另开一轮专门处理小部件，默认每 0.43 秒最多保留 3 次替换。大件全部被否决时，小部件仍有完整的机会。</p>
      <p>小部件先做可见性检查，再用加权随机抽样。距离越近，排到前面的机会越大。所在房间和外框碰到视锥的家具还会得到额外权重。先让不同家具各换一处，有余量再回到同一件。一个位置连续四轮里至多中选一次。<strong>附近还有多少安全的候选，决定了每轮实际能改多少。</strong></p>
      <details><summary>手动试一次加权抽样</summary>
        <p>在 ${link("play.js","play.js")} 找 <code>score</code>。每个候选独立抽取 0 到 1 的数 U，用下面的分数从小到大排。d 是玩家到部件平面投影的最短距离，单位为米。</p>
        <pre><code>分数 = −ln(U) × (0.55 + d²)
家具外框碰到当前视锥时，再乘 0.18
部件位于当前房间时，再乘 0.035</code></pre>
        <p>同房、同样远的两个安全格子，一个在画面边缘的书架上，一个在身后的书架上。前者被选中的相对权重约为后者的 5.6 倍。这里用外框与视锥相交来近似玩家的注意力。</p>
      </details>
    </section>
    <section id="fold-letters">
      ${heading(4,"怎样让玩家自己发现回头的用处？")}
      <p>开场把桌上的第一枚封蜡放在视线中心。环形光晕回应注视，流动的光点引你移开视线，三枚空菱形呼应桌上三个空位。游戏中没有说明牌。${link("index.html?seed=12","先试着走完这一段 ↗")}</p>
      <details><summary>展开完整路线和结局提示</summary>
        <ol class="fold-steps">
          <li>单击画面，注视金色封蜡约 0.84 秒。跟着光点转头，让整封信离开画面。听到回音后回头看纸燕，它会飞到铜环下。第一枚菱形亮起。</li>
          <li>寻找青色封蜡。试着刚好把信藏到画面一侧，同时保留另一列书。回头让第二只纸燕归位。</li>
          <li>沿地上的光点穿过门，在邻室矮柜上找到红色封蜡。站在门边也能试试让墙挡住它。第三只纸燕会穿门飞回书房。</li>
          <li>回到书桌前，注视铜环约 1.12 秒。三只纸燕一起飞起，和弦落下后仍然可以探索。按 G 从头开始。</li>
        </ol>
        <p>目标在 2.85 米内才能触发，正对时也可以单击、按 E 或空格。每次转头要连续隐去目标超过 0.22 秒。走远迷路时，按 G 回到书桌，保留已归巢的数量并重建房间。触屏左侧移动、右侧转头，出现回转图标时点它返回。</p>
      </details>
      <p>这个目标给无限生成器加了一点记忆。布置书房和邻室时先验证可走通，暂时保留两间房、共用门和三个承载信件的家具。周围的抽屉、书格、花枝继续改写。离开很远导致任务房间移出缓存后，用 G 重建起点。也可进入 ${link("index.html?free","纯探索模式")}，让所有房间都参与更新。</p>
      <p>按 H 打开生成参数。想看局部，把大件尝试上限设为 0，部件上限调到 6。想单看整屋变化，把部件上限设成 0。按 P 暂停生成，按 N 单步，按 C 在玩家和自由相机之间切换。自由相机用 WASD 移动，Q 和 E 升降。任务时钟在观察期间暂停。</p>
    </section>
    <section id="fold-pixels">
      ${heading(5,"在两个机位验证一次改写")}
      <p>观察机位要拍到变化，玩家机位要保住原画。改写前后各画一次，逐像素比较红绿蓝三个通道。门框旁、竖屏和线框都要试，因为画面边缘更容易暴露一次错误替换。</p>
      <dl class="fold-numbers"><div><dt>72 组</dt><dd>固定机位的前后画面</dd></div><div><dt>0 / 17,625,600</dt><dd>检测到变化的像素 / 比较总数</dd></div></dl>
      <p>这一批有 240 次部件替换，其中 89 次用到了遮挡。另有 10 次行走中刷新缓存，比较前后图像也一致。光影从当前画面的深度和颜色估算，避免背后的家具把影子投进眼前。测试冻结了主动引导动画，只验证这些采样机位下的自动生成。</p>
      <pre><code>node afterglance/wing/check.cjs --sample
node tools/capture-home.mjs wing</code></pre>
      <p>第一条命令复测图 3，检查 16 类家具的几何范围、相邻部件隔离、100 个种子的放置和四次通关。第二条命令会给出本机地址，用支持 WebGL 2 的浏览器打开即可重绘图版。路线见 ${link("route.js","route.js")}，注视和飞行见 ${link("flight.js","flight.js")}。</p>
      <footer><a href="#report/home">← 上一篇《无址》</a>${link("index.html","随机开一间新书房 ↗")}</footer>
    </section>
  </article>`;
  function bays(yaw,pitch,previous){
    const view=(a,b)=>{
      const g=Veil.lens(0,1.14,a*Math.PI/180,16/9,b*Math.PI/180,66,1.62);
      return {g,planes:DetailSight.lens(g),faces:[]};
    };
    const current=view(yaw,pitch),prior=view(0,-20);
    const count=[0,0,0];
    let svg='<rect x="23" y="11" width="282" height="304" rx="6" fill="#142f46"/>';
    const colors=["#255798","#8c6acd","#c96826"];
    for(let i=0;i<5;i++)for(let j=0;j<3;j++){
      const x=(j-1)*.414,y=.139+i*.39;
      const boxes=[.145,.30].map(h=>[x-.188,-.10,x+.188,.1,y,y+h]);
      const k=!DetailSight.allow(boxes,[current])?0:previous&&!DetailSight.allow(boxes,[prior])?1:2;
      count[k]++;
      const u=32+89*j,v=20+58*(4-i);
      svg+=`<g transform="translate(${u} ${v})"><rect width="85" height="53" rx="3" fill="${colors[k]}"/>`;
      for(let t=0;t<6;t++){
        const h=20+(t*7+j*19+i*3)%21;
        svg+=`<rect x="${8+t*12}" y="${47-h}" width="9" height="${h}" rx="1" fill="#fff" opacity="${.43+(t+i+j)%4*.13}"/><path d="M${9+t*12} 40h7" stroke="${colors[k]}"/>`;
      }
      svg+="</g>";
    }
    svg+=`<text x="338" y="61" font-size="19" fill="#42566e">可重排的书格</text><text x="334" y="133" font-size="58" font-weight="600" fill="#b15317">${count[2]} / 15</text>`;
    ["当前画面","上一帧","可重排"].forEach((name,i)=>{
      svg+=`<rect x="340" y="${170+i*40}" width="13" height="13" rx="3" fill="${colors[i]}"/><text x="367" y="${183+i*40}" font-size="19" fill="#253e5b">${name}</text><text text-anchor="end" x="522" y="${183+i*40}" font-size="20" fill="#253e5b">${count[i]}</text>`;
    });
    return {svg,count};
  }
  function draw(){
    const a=$("wing-yaw"),b=$("wing-pitch"),prior=$("wing-prev");
    function update(){
      const {svg,count}=bays(+a.value,+b.value,prior.checked);
      $("wing-y").textContent=a.value+"°";$("wing-p").textContent=b.value+"°";
      $("wing-bays").innerHTML=svg;
      $("wing-summary").textContent=`当前保护 ${count[0]} 格，上一帧额外保留 ${count[1]} 格，余下 ${count[2]} 格可重排。`;
    }
    a.oninput=b.oninput=prior.onchange=update;update();
  }
  return {items,markup,draw,bays};
})();
