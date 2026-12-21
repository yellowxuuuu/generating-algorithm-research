"use strict";
// All interactive examples use the prototype's generator and visibility test.
const homeReport=(()=>{
  const items=[["home","隔墙后换了一间厨房"],["cover","门缝能挡住一次更新吗"],["living","六种客厅，哪间好住"],["walk","地图怎样跟着人走"]];
  const link=(file,label=file)=>`<a href="afterglance/home/${file}" target="_blank" rel="noopener">${label}</a>`;
  const fly="index.html?seed=12&fly&pause";
  const group=(key,desc,names)=>`<div class="fold-toolbar"><div role="group" aria-label="${desc}">${names.map((s,i)=>`<button type="button" data-${key}="${i}">${s}</button>`).join("")}</div></div>`;
  const markup=plate=>`<article class="essay fold-report home-report" aria-label="无址实验报告">
    <section id="fold-home">
      <div class="fold-kicker"><span>《无址》　/　无限室内</span>${link(fly,"自由视角")}${link("index.html","进入游戏 ↗")}</div>
      <h1 tabindex="-1">你盯着门，隔壁客厅变成了厨房</h1>
      <p class="fold-lead">拖动白线，看黄沙发的位置。那里多了一口锅。切到「玩家视角」，看门里那张餐桌。客厅就在它左边，和你只隔着墙。墙替它争取到了一次重新布置的机会。</p>
      ${plate}
      <p class="fold-method">种子 12，画幅 16∶9。固定玩家相机，记录开局和第 4 轮结束时的画面。自由相机飞到左前方，掀掉屋顶拍下两张近景。实景和线框都从游戏网格渲染。</p>
      <p>${link("index.html?seed=12&fly&tune","打开实时调参台")}，按 H 收起或展开。把结构提案调到 0%，再把整屋重布置调到 100%，观察同一套门窗下的家具变化。关闭「允许遮挡区更新」可以单独比较视锥外变化。参数在下一轮生效，复制链接可从相同种子和参数重新开始。</p>
      <h3>两台相机，只有一台决定世界</h3>
      <p>${link(fly,"打开暂停的自由视角")}，按四次 <strong>N</strong>，看餐桌左侧的房间。金色人形留在原地，小窗实时显示他眼前的画面。橙框标出移走的物件，青绿色标出新物件。按 <strong>P</strong> 让时间继续，再按 <strong>C</strong> 回到他眼里。</p>
      <p>单击锁定鼠标，WASD 移动。按 C 可以随时离开身体观察，Q 下降，E 上升。M 打开平面图，V 看线框，Esc 释放鼠标。用不同画幅或转过头，下一轮允许改变的地方也会随之改变。</p>
      <p><strong>试试抽屉。</strong>${link("index.html?seed=71&pause","从柜子旁开始")}，向右下方看，等画面中心出现空心圆，按 E、空格或单击。抽屉打开，柜顶的盆栽和书留在原处。再找找窗帘、推拉柜门、水龙头、灶火、台灯和床上的被子。主动操作会暂时保留这件东西 1.55 秒，之后只要看得见，它就继续留在原处。</p>
      <details><summary>触屏怎么试？</summary><p>左侧拖动走路，右侧拖动转头，轻点画面中心互动。双击左上角暂停，右上角看平面图，左下角切换自由视角，右下角推进一轮。自由视角的升降需要键盘。</p></details>
    </section>
    <section id="fold-cover">
      <h2 tabindex="-1"><span>02</span>隔着一道门缝，还能换灯吗？</h2>
      <p>在<a href="#report/moves">《移间》</a>里，只要东西落在朝前的视锥内，隔着几堵墙都会把它保留下来。这次给每次改动一个更具体的问题。<strong>从眼睛出发，有哪一条视线可能碰到被移走的旧东西，或将要出现的新东西？</strong></p>
      <figure class="fold-diagram home-demo">
        <figcaption><b>图 2</b>　眼睛前方 4 米处准备增加一盏落地灯。把灯的包围盒投到前方的遮挡面上。虚线画的是整个盒子的投影，实色是可用来证明遮挡的部分。</figcaption>
        ${group("screen","更换遮挡物",["实墙","16 毫米缝","高衣柜","矮扶手椅"])}
        <svg id="home-silhouette" viewBox="0 0 540 274" role="img" aria-label="灯的投影与前方遮挡面的重叠范围"></svg>
        <label class="fold-range">灯向右移<input id="home-offset" type="range" min="0" max="220" step="1" value="0"><output id="home-distance" for="home-offset"></output></label>
        <div id="home-verdict" class="fold-result" role="status"></div>
      </figure>
      <p>先在实墙中央留一道缝，接着把灯往右推。只要还有一点投影落在缝上，这次新增就会被否决。换成衣柜，把灯继续往右移，它又会从柜边露出来。扶手椅只遮住低处，椅背上方还看得到灯罩。</p>
      <h3>怎样把这道判断写进程序</h3>
      <p>对着墙面看，眼睛到墙的距离是 d，灯上某一点离眼睛的纵深是 D，它在横向偏了 x。相似三角形告诉我们，这个点在墙上偏了 <code>x × d / D</code>。高度也照算。用整个盒子的八个角求出最宽、最高和最低处，再向内收紧遮挡面的边界，给浮点误差留余量。</p>
      <p>只取原地保留的实心部分。门洞要挖空，衣柜取背板，桌腿之间留空。倘若这一轮恰好要拆掉那堵墙，它就失去了替后面家具遮挡的资格。长物体可以折半再算，最多分四层，每一小块都要通过。</p>
      <pre><code>每 0.43 秒试一轮，最多提出 13 个方案
    比较新旧场景，取出将消失与将出现的全部构件
    保护玩家脚边 83 厘米，也保护刚被操作的物件
    对上一帧和当前帧的玩家相机分别检查
        视锥外或超过可见距离的部分可以放行
        视锥内的部分必须被保留下来的实体完全遮住
    有疑问就丢弃整份方案，成功则一起替换模型和碰撞体</code></pre>
      <figure class="fold-diagram room-replay">
        <figcaption><b>图 3</b>　回放图 1 的第四轮。白色箭头是玩家，蓝色区域画出眼睛高度的一层视线。对照左上方家具和正前方餐桌。</figcaption>
        <canvas id="home-map" width="960" height="780" role="img" aria-label="玩家前方隔墙后的一次真实房间用途变化"></canvas>
        ${group("replay","查看第四轮前后",["改动前","改动后","叠加差异"])}
        <div id="home-status" class="fold-result" role="status"></div>
      </figure>
      <p>蓝色扇形帮助定位。真正决定结果的是上面那套三维检查，还要算俯仰和物体高度。它会多保留一些实际看不见的物体，例如隔着一片枝叶或只露出包围盒空角的灯。</p>
    </section>
    <section id="fold-living">
      <h2 tabindex="-1"><span>03</span>都走得通，哪间更像有人住？</h2>
      <p>想象你坐在沙发上，手里有一杯茶。往哪边伸手才能放下杯子？光靠检查门能不能打开，程序很难回答这个问题。这里给同一间 6.8 × 4.9 米的客厅摆六次家具，记下每次有多少地方用着别扭。</p>
      <figure class="fold-diagram home-demo">
        <figcaption><b>图 4</b>　六份草图来自游戏的布置程序。上边是窗，两侧留门。虚线连接沙发与茶几的中心。先看第 1 稿和第 6 稿，比较两者的「顺手」和「采光」。</figcaption>
        <svg id="home-layout" viewBox="0 0 492 365" role="img" aria-label="客厅家具位置和沙发与茶几的中心连线"></svg>
        ${group("layout","选择布置草稿",["第 1 稿","2","3","4","5","第 6 稿"])}
        <div class="home-costs" id="home-costs"></div>
        <div class="fold-result" id="home-assess" role="status"></div>
      </figure>
      <p><strong>先留出人的位置。</strong>给每件家具的占地向外加 31 厘米，沿所有矩形的边切开剩余地面。从一扇门向外搜索，检查能否走到每个门口、书桌前和柜门前。抽屉拉开的距离也提前留好。游戏里角色半径是 25 厘米，这样能留出一些转身余量。</p>
      <p><strong>再给生活习惯打分。</strong>坐在沙发上，正前方 1.4 米是茶几中心的理想位置。茶几偏向侧面一米，加 1.25 分，前后偏差一米，加 1.88 分，这项最多加 5 分。靠窗距离、灯能否照到座椅、座椅是否挡住出门路线各有代价，总分越低越好。</p>
      <p>第 6 稿赢在茶几和窗边位置。它也暴露了评分的漏洞，书架仍能挡住一部分窗户。程序只量沙发到窗中心的距离。要解决这个问题，可以从坐姿眼高向窗格发几条射线，按还能看见多少天空计分。</p>
      <h3>把一件事和它需要的东西一起生成</h3>
      <p>一间房会被分配成客厅、书房、卧室、厨房或餐厅。厨房倾向挨着餐厅，卧室倾向避开过道，床头柜靠近枕头，灶台靠近水槽。布局也允许偶尔变差，沿用<a href="#report/heat">上一版的接受概率</a>。有时整间房换用途，有时只是一本书挪了位置、一盏灯亮了，或沙发上多了条毯子。</p>
      <figure class="room-study"><table><thead><tr><th>同一批房间</th><th>主要三件齐全</th><th>平均代价 ↓</th></tr></thead>
        <tbody><tr><th>取第一稿</th><td>744 间</td><td>4.35</td></tr><tr><th>六稿择优</th><td>898 间</td><td>2.28</td></tr></tbody></table>
        <figcaption>12 个种子、1,152 间房，各固定用途后生成六份草稿。以客厅为例，主要三件指沙发、茶几、单人椅。实玩中新建近处房间试六次，远处先试两次，重布置试五次。</figcaption></figure>
      <p>择优让 154 间房多凑齐了主要家具。评分里本来就奖励这一点，表格验证的是规则能影响结果。房间是否自然、有无重复感，还需要玩家实际走一遍。</p>
    </section>
    <section id="fold-walk">
      <h2 tabindex="-1"><span>04</span>一直走，起点去了哪里？</h2>
      <p>玩家走到哪，程序就把周围的一片房子保存在内存里。最远显示 14.6 米。离暂存区域的一条边不到 24.6 米时，程序在那一边接上一排随机宽度的房间。远端超过 38.3 米时，整间回收远处的房子，沿留下的凹凸边界重新补齐。这里没有预先画好的小区边界。</p>
      <p>为什么多留十米？新开一道门，旁边房间的一张床可能要让路。最长房间深 8.65 米，整个房间都得藏在视距外。玩家掉头再来，原地址可以长出完全不同的房子。附近即使原地站着，程序也会优先在身边尝试开门、移墙或换家具。</p>
      <dl class="fold-numbers"><div><dt>1,936.8 米</dt><dd>角色穿过 221 道门走出的往返路程</dd></div><div><dt>152 间</dt><dd>这次行走中同时保留的房间峰值</dd></div></dl>
      <p>用种子 62 暂停局部改建，保留远处生成。让角色按当前门路向东走出 450 米，再折回原来的横坐标。途中接入 4,685 间，回收 4,665 间，起点那间已经被回收。这个测试验证连续行走和内存中的房间数。恢复改建后，任何一刻有路可走，原路却可能改变。</p>
      <p>窗也参与抽签。平墙可以换成带帘的窗，窗外的水面、树冠、山脊或傍晚楼群随种子和视线绘制。这里的窗景是一层材质，另一侧仍可能通向室内。建筑保持单层直角，房间用途局部配对，走久了可能连续经过几间餐厅。</p>
      <h3>怎样检查穿帮</h3>
      <p>转动和俯仰玩家视角，12 个种子各推进 100 轮。通过的 1,196 次修改里，1,002 次靠视野范围就能放行，194 次要靠实体遮挡才成立。另有 506 份候选因为可能被看见而放弃。</p>
      <p>再用 WebGL 分别渲染修改前后两帧，锁住同一台玩家相机，逐像素比较 RGB。种子 12 的 66 次成功更新中有 31 次使用遮挡，覆盖横屏、竖屏、线框和门框边缘。共比较 11,664,000 个像素，差异为零。另测连续行走中的 12 次网格缓存刷新，也得到零差异。这些数据只覆盖这次取样。</p>
      <details><summary>代码入口与复现步骤</summary>
        <p>${link("space.js")} 的 roll 管远处接续，${link("life.js")} 的 routes 和 score 负责通路与布置。${link("run.js")} 提出修改，${link("veil.js")} 的 check 复查新旧包围盒。${link("build.js")} 建模，${link("light.js")} 绘窗景，${link("game.js")} 管两台相机。</p>
        <pre><code>node afterglance/home/check.cjs
node tools/capture-home.mjs</code></pre>
        <p>第一条命令复核几何、视线、抽屉与往返路线。第二条命令会打印一个本机地址，用支持 WebGL 2 的浏览器打开，脚本会重拍八张对照图并输出像素检查结果。</p>
      </details>
      <footer><a href="#report/rooms">回看《移间》的固定外框</a>${link(fly,"从第四轮客厅改建开始试")}</footer>
    </section>
  </article>`;

  function replay(){
    const w=new Household(12),g=Veil.lens(...w.eye);
    for(let i=0;i<3;i++)w.step(g);
    const before=w.s,move=w.step(g);
    const count=move.change.gone.concat(move.change.born).filter(v=>Rooms.seen(Veil.box(v),g)).length;
    return {before,after:w.s,g,move,count};
  }
  function silhouette(mode,offset){
    const g=Veil.lens(0,0),rng=Rooms.random(3);
    const lamp=Life.item("lamp",offset/100,-4,1,1,rng);
    const v=mode<2?{a:1,p:-2,lo:-5,hi:5,door:mode?{lo:-.008,hi:.008}:null}:
      Life.item(mode===2?"closet":"seat",0,-2,1,1,rng);
    const cores=Veil.cores(v);
    const obstacles=cores.map(b=>({v,faces:Veil.screen(g,b)}));
    const verdict=Veil.check({gone:[],born:[lamp]},[{g,obstacles}]);
    const ok=verdict==="occluded";
    // Elevation on the near face of the blocker at the eye's actual height.
    const r=Veil.box(lamp),depth=-cores[0][3]+.002;
    const xs=[],ys=[];
    for(const z of [r[1],r[3]]){
      for(const k of [0,2])xs.push(-r[k]*depth/z);
      for(const k of [4,5])ys.push(g.y-(r[k]-g.y)*depth/z);
    }
    const X=x=>226+x*135,Y=y=>258-y*91;
    const rect=(a,b,c,d,attr)=>`<rect x="${X(a)}" y="${Y(d)}" width="${135*(c-a)}" height="${91*(d-b)}" ${attr}/>`;
    const color=ok?"#087959":"#b84320";
    const svg=`<rect width="540" height="274" fill="#e7eef6"/>
      ${cores.map(b=>rect(b[0]+.009,b[4]+.012,b[2]-.009,b[5]-.012,'fill="#a5c1d9" stroke="#527b9c" stroke-width="1.5"')).join("")}
      <path d="M0 ${Y(g.y)}H540" stroke="#375978" stroke-dasharray="5 6" stroke-width="1.5"/>
      <g fill="#193d61" font-size="17"><text x="14" y="${Y(g.y)-8}">视线高度</text><text x="14" y="249">地面</text></g>
      <path d="M0 258H540" stroke="#547497" stroke-width="2"/>
      ${rect(Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys),`fill="${color}" fill-opacity=".13" stroke="${color}" stroke-width="3" stroke-dasharray="6 3"`)}
      <g fill="${color}" transform="translate(${X(offset/100*depth/4)} ${Y(g.y+(1.51-g.y)*depth/4)})">
        <path d="M-7 -6H7L10 6H-10Z"/><path d="M0 4v${1.51*91*depth/4-4}m-8 0h16" fill="none" stroke="${color}" stroke-width="3"/>
      </g>`;
    const note=ok?"可以更新。灯的整个包围盒都有遮挡。":"保留原状。灯有一部分可能被看到。";
    return {svg,verdict,note:note+["只有继续保留这堵墙，才能用它挡住灯。","门缝按实际比例绘制，边缘留出安全余量。","检查时只使用实心背板。","椅背只挡住下半部的一小段。"][mode]};
  }
  function layouts(){
    const walls=[{a:0,p:0,door:{lo:3.1,hi:4.3}},{a:0,p:6.8,door:{lo:.7,hi:1.9}},{a:1,p:0,sky:43,lo:0,hi:6.8}];
    const c=Life.context([0,0,6.8,4.9],walls),rng=Rooms.random(23);
    return Array.from({length:6},()=>Life.draft(c,"living",rng));
  }
  function plan(drafts,i){
    const {list,score}=drafts[i],get=k=>list.find(v=>v.kind===k);
    const names={sofa:"沙发",tea:"茶几",shelf:"书架",seat:"椅",lamp:"灯",chest:"矮柜",rack:"衣架",fern:"盆栽"};
    const x=n=>42+n*60,y=n=>40+n*60;
    const s=get("sofa"),t=get("tea");
    const furniture=list.map(o=>{
      const [a,b,u,v]=o.box,w=(u-a)*60,h=(v-b)*60;
      const color=({sofa:"#255a99",tea:"#c16128",seat:"#6383a6",fern:"#548776",lamp:"#a77729"})[o.kind]||"#807064";
      const rotation=w<h&&names[o.kind].length>1?-90:0;
      const size=o.kind==="lamp"?15:17;
      return `<g transform="translate(${x(o.x)} ${y(o.z)})">
        <rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="${["lamp","fern"].includes(o.kind)?21:5}" fill="${color}"/>
        ${["sofa","seat"].includes(o.kind)?`<path d="${o.a?`M${-w/2+3} ${-o.sign*(h/2-5)}h${w-6}`:`M${-o.sign*(w/2-5)} ${-h/2+3}v${h-6}`}" stroke="#172f50" stroke-width="6"/>`:""}
        <text transform="rotate(${rotation})" y="6" fill="white" font-size="${size}">${names[o.kind]}</text></g>`;
    }).join("");
    const svg=`<g text-anchor="middle" font-size="18" fill="#264363">
      <rect x="42" y="40" width="408" height="294" fill="#f5e8d3"/>
      <path d="M42 226V40H450V82M450 154V334H42V298" stroke="#3b526b" stroke-width="8" fill="none"/>
      <path d="M48 40H444" stroke="#64c6da" stroke-width="7"/>
      <text x="246" y="25">窗</text><text x="23" y="269">门</text><text x="471" y="125">门</text>
      <path d="M${x(s.x)} ${y(s.z)}L${x(t.x)} ${y(t.z)}" stroke="#b85a29" stroke-width="3" stroke-dasharray="6 4"/>
      ${furniture}</g>`;
    const best=Math.min(...drafts.map(d=>d.score.total));
    const costs=Object.entries({use:"齐全",reach:"顺手",light:"采光",privacy:"隐私",density:"疏密",comfort:"舒适"}).map(([k,label])=>
      `<span>${label}<b>${score[k].toFixed(2)}</b></span>`).join("");
    const dx=Math.abs(s.a?t.x-s.x:t.z-s.z),dz=s.sign*(s.a?t.z-s.z:t.x-s.x);
    const note=`第 ${i+1} 稿，总代价 ${score.total.toFixed(2)}${best===score.total?"，六稿中最低":""}。以沙发为准，茶几在${dz<0?"后":"前"}方 ${Math.abs(dz).toFixed(2)} 米，向侧面偏了 ${dx.toFixed(2)} 米。`;
    return {svg,costs,note};
  }
  function draw(){
    const data=replay(),drafts=layouts(),offset=$("home-offset");
    function choose(key,initial,render){
      const buttons=main.querySelectorAll("[data-"+key+"]");
      const select=i=>{
        buttons.forEach((b,j)=>b.setAttribute("aria-pressed",j===i));
        render(i);
      };
      buttons.forEach((b,j)=>b.onclick=()=>select(j));
      select(initial);
    }
    choose("screen",0,i=>{
      offset.oninput=()=>{
        const cm=+offset.value,d=silhouette(i,cm);
        offset.style.setProperty("--fill",100*cm/220+"%");
        $("home-distance").textContent=cm+" cm";
        offset.setAttribute("aria-valuetext",cm+" 厘米");
        $("home-silhouette").innerHTML=d.svg;
        $("home-verdict").textContent=d.note;
      };
      offset.oninput();
    });
    choose("replay",2,i=>{
      const {before,after,g,move,count}=data;
      HomeView.map($("home-map"),i?after:before,g,i===2?[{change:move.change,alpha:1}]:[]);
      $("home-status").textContent=[
        "客厅中有沙发、茶几、单人椅和落地灯。",
        "同样的门窗，现在屋里有水槽、炉灶、推车、衣架和盆栽。",
        `橙色虚线标出移走的 ${move.change.gone.length} 组家具，绿色实线标出增加的 ${move.change.born.length} 组。共 ${count} 组落在视锥范围内，隔墙遮住了全部改动。`][i];
    });
    choose("layout",0,i=>{
      const d=plan(drafts,i);
      $("home-layout").innerHTML=d.svg;
      $("home-costs").innerHTML=d.costs;
      $("home-assess").textContent=d.note;
    });
  }
  return {items,markup,draw,replay,silhouette,layouts,plan};
})();
