"use strict";
// Two thin sections through the actual generator. Only the first edit is
// diagrammed, so that the reader can isolate the effect of subtracting air.
const binderyReport=(()=>{
  const items=[["library","转身前后的图书馆"],["join","接缝上怎样留出路"],["stair","卡在第六级的原因"],["proof","验证与复现"]];
  const play='<a href="afterglance/bindery/index.html?seed=57024" target="_blank" rel="noopener">进入《错页馆》 ↗</a>';
  const src=f=>`<a href="afterglance/bindery/${f}" target="_blank" rel="noopener">${f}</a>`;
  const markup=plate=>`<article class="essay fold-report" aria-label="错页馆实验报告">
    <section id="fold-library">
      <div class="fold-kicker"><span>《错页馆》　/　室内生成实验</span>${play}</div>
      <h1 tabindex="-1">转过身，门还通向阅览室吗？</h1>
      <p class="fold-lead">站在楼梯脚下，朝前看两秒。你身后的高窗、门框和整排书架已经被斜着切开，接上了一座朝向不同的图书馆。</p>
      ${plate}
      <p class="fold-method">同一机位，种子 57024。固定相机对着楼梯，推进 44 次，每次 0.051 秒，完成三次拼接。只在取图时转向身后。实景和线框均由游戏直接绘制。</p>
      <h3>连续函数画得出一堵直墙吗？</h3>
      <p>可以。令 x 表示到墙中心面的带符号距离，单位为米。取 <code>F = |x| − 0.05</code>，把负值填成实心，就有了一堵 10 厘米厚、两面平直的墙。这个函数连续，中间还有个尖角。</p>
      <p>困难出在<strong>怎么采样、怎么把两套结构接起来</strong>。沿用<a href="#report/field">《折界》的 25 厘米间距</a>，让这堵墙恰好夹在两个采样点中间。两端的值都是 +0.075，提取网格时整堵墙就漏掉了。把两座楼的场值平均，门框和踏步的尺寸也很难保住。</p>
      <p>这次把位置、厚度和朝向直接写进带有平面的实体。先选一条走廊的方向，沿两侧排出长短不同的墙段，给开口留宽度，余下的墙段才容纳得下书架或窗格。楼梯从首级位置一路推算到平台，跨廊再从平台伸出去。每次生成可以重新选方向、跨度、挑空和开口。</p>
      <p>同一张搁板也可以被切成两半。靠近画面的那半边留在原处，另一半可能接上一段栏杆。回头看到带细斜纹的黄铜色平面，就是木料和墙体被切断后新封的断口。</p>
    </section>

    <section id="fold-join">
      <h2 tabindex="-1"><span>02</span>从旧门口借一段空气</h2>
      <p>两座图书馆各自都有通道，拼起来却可能正好用新书架堵住旧门。试着在下面的平面图里走一遍。蓝点是你，向上看楼梯。沿橙线向下退，看看身后的路会经过什么。</p>
      <figure class="fold-diagram">
        <figcaption><b>图 2</b>　眼高 1.62 米处的水平切片。只看图 1 中的第一次改写。</figcaption>
        <svg id="shelf-plan" role="img" viewBox="0 0 720 430" aria-label="旧建筑与新建筑拼接的眼高平面图"></svg>
        <div class="fold-key"><span style="--key:#183c57">旧馆</span><span style="--key:#247b70">新馆</span><span style="--key:#e47b34">通路</span><span style="--key:#4166d8">当前视野</span></div>
        <div class="fold-toolbar"><div role="group" aria-label="拼接步骤">
          <button data-slice="0">原平面</button><button data-slice="1">直接拼接</button><button data-slice="2">留出通路</button>
        </div></div>
        <div class="fold-result" role="status" id="shelf-note"></div>
      </figure>
      <p>程序沿切线搜索，试探旧侧的脚下高度和站立净空。找到一段能容人通过的空隙，就把这片空气向新侧延伸。图中选中的通道宽 1.36 米、高 2.32 米，从参考点向前延伸 4.35 米。新书架、墙、柜台只要压进这片空气，都要切掉伸进来的部分。在二层，还会在脚下接一段板。</p>
      <p>怎么从木柜上挖掉一块长方体？拿通道的六个面依次切木柜。每一刀分出两部分，外面的那块可以立即保留，剩下的传给下一刀。六刀之后手里剩下的部分同时在六个面以内，正是占用通路的那块木料。</p>
      <pre><code>旧侧 = 保留(旧建筑, 切面朝向相机的一侧)
空隙 = 探测旧侧能站立的位置()
新侧 = 保留(另一套建筑, 切面背向相机的一侧)
若找到空隙
    新侧 = 新侧 − 沿空隙延伸的长方体
复查相机和脚下，再一起换入网格与碰撞体</code></pre>
      <details><summary>切面经过一块大墙，怎样让眼前的线框也不动？</summary>
        <p>沿视锥的近面、左右面和上下面轮流向外偏移切面。先把大面细分，让每片在 x、y、z 三个轴上都最多占 0.78 米。这样任意两点的距离至多是 <code>√3 × 0.78 ≈ 1.351 m</code>，小于预留的 1.39 米。能碰到切刀的小面，整个都在画面外。</p>
        <p>看 ${src("cut.js")} 里的 <code>crop</code>。一条边的两端位于切面两侧，带符号距离分别为 a、b 时，交点比例就是 <code>a / (a − b)</code>。这与<a href="#report/mesh">上次找零点</a>用的是同一个算式。这次直接裁多边形，再把交点围成封口。</p>
        <p>计算分散到多帧。提交前会把切面与当前帧和上一帧的视锥逐一比较，再复查人的位置。玩家在计算期间转身，旧切面失去安全余量时，整份草稿就作废。</p>
      </details>
    </section>

    <section id="fold-stair">
      <h2 tabindex="-1"><span>03</span>楼梯为什么卡在第六级？</h2>
      <p>第一次试走种子 50470，每级 17.5 厘米，单级高度都能跨过去。人走到第六级却卡住了。把楼梯沿着行走方向剖开，才能看见头顶那座横过来的桥。</p>
      <figure class="fold-diagram">
        <figcaption><b>图 3</b>　把人挪到第七级，再切换跨廊位置。虚线表示通行所需的 1.87 米高度。</figcaption>
        <svg id="shelf-stair" viewBox="0 0 720 346" role="img" aria-label="楼梯与跨廊净空剖面"></svg>
        <div class="fold-toolbar"><div role="group" aria-label="跨廊位置">
          <button data-bridge="0">原位置</button><button data-bridge="1">留足净空</button>
        </div></div>
        <label class="fold-range">踏步<input type="range" min="1" max="18" value="7" id="shelf-step"><output for="shelf-step" id="shelf-level"></output></label>
        <div class="fold-result" role="status" id="shelf-room"></div>
      </figure>
      <p>第六级高 1.05 米，跨廊底面高 2.92 米，正好剩 1.87 米。再上一级只剩 1.695 米。解决办法是让跨廊先读楼梯的总进深，再限制它能盖住哪几级。改完之后，原来受阻的种子能走完 18 级，抵达 3.15 米的平台。</p>
      <p>这里有两种完全不同的正确性。一块板可以有严密的三角面，摆放位置却让人撞头。<strong>室内生成要同时设计实心的构件和人能穿过的空隙。</strong></p>
    </section>
    <section id="fold-proof">
      <h2 tabindex="-1"><span>04</span>把两种正确性分开验证</h2>
      <dl class="fold-numbers"><div><dt>45,211</dt><dd>图 1 正前方保持一致的三角面记录</dd></div>
        <div><dt>9 / 9</dt><dd>测试种子的初始楼梯可抵达二层</dd></div></dl>
      <p>测试展开每个三角面的三个顶点，逐字节比较位置、法线、材料编号、局部方向和风格参数。统计包含落在视锥内又被前方物体挡住的面。另一次测试让相机在计算中途转 180°，检查过期草稿会被丢弃。</p>
      <p>试走测试沿初始楼梯中轴移动，直接查询游戏使用的碰撞实体。九座初始楼梯都能走通。反复拼接之后，从楼上走回原来的门口又会怎样？这条路线还缺少完整的验证。</p>
      <h3>试玩记录 · 画面接得上，路线仍可能断掉</h3>
      <p>这版室内实验的试玩评价是「效果一般」。回看<a href="#report/join">图 2</a>，切到「留出通路」，留意橙线的两个端点。程序只为切口附近的一小段路挖出了空间。更远处仍可能遇到悬空的半截书架、断廊或死路。</p>
      <p><strong>保住一条熟悉的路线，能让人更容易认出原来的房间吗？</strong>这个猜想还可以单独验证。让两组玩家从门口走到楼梯再回头。第一组只保留门口的空隙，第二组保留从门口通往楼梯的整段路。请两组人指出来时的门，再试着走回去，分别记录认对门和走回门口的人数。</p>
      <p class="fold-method">实验范围为约 30 × 32 米的封闭外壳。外墙、底板和顶盖固定，内部反复重建。搁板、台阶、门框有实体厚度，书脊和木纹由着色器绘制。窗格用发光材质表现日光。</p>
      <h3>亲自试一次</h3>
      <p>${play}，单击画面控制视角，WASD 移动，V 切换线框，Esc 释放。站在红毯上看着楼梯，等几秒再回头找门。再走上楼，一直低头看台阶，抬头检查上面的楼板。<a href="afterglance/bindery/index.html" target="_blank" rel="noopener">随机生成另一座馆 ↗</a></p>
      <p>从 ${src("plan.js")} 里的 <code>edition</code> 看构件如何互相定位，再到 ${src("cut.js")} 读 <code>passage</code>、<code>subtract</code> 和 <code>draft</code>。材质在 ${src("paper.js")}。在项目根目录执行下面这行，可以重跑可见面、过期草稿、通路和楼梯测试。</p>
      <pre><code>node afterglance/bindery/check.cjs</code></pre>
      <footer><a href="#report">回看《折界》的曲面生成</a><a href="#report/library">回到对照图 ↑</a></footer>
    </section>
  </article>`;

  const fmt=x=>x.toFixed(3);
  function planDrawing(){
    const old=Plan.edition(57024,true),next=Plan.edition(1957740733,false);
    function section(boxes){
      return boxes.filter(b=>Math.abs(b.y-1.62)<=b.h/2).map(b=>{
        const points=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
          const x=b.x+(u*b.w*b.c-v*b.l*b.s)/2,z=b.z+(u*b.w*b.s+v*b.l*b.c)/2;
          return fmt(360+40*x)+","+fmt(153+40*z);
        });
        return "M"+points.join("L")+"Z";
      }).join("");
    }
    const blue=section(old),green=section(next);
    // For the first edit, the near plane has pitch .064. At eye level the
    // retained region ends 1.35 / cos(.064) m behind the camera.
    const seam=153+40*1.35/Math.cos(.064);
    const end=153+40*5.6585491344,span=40*1.36;
    const corridor=`<rect x="${360-span/2}" y="${seam}" width="${span}" height="${end-seam}"/>`;
    return phase=>`<defs>
      <pattern id="squares" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M0 40V0H40" stroke="#d2dfe5" fill="none"/></pattern>
      <clipPath id="beforeCut"><rect width="720" height="${phase?seam:430}"/></clipPath>
      <clipPath id="afterCut"><rect width="720" height="430" y="${seam}"/></clipPath>
      <mask id="pathway"><rect width="720" height="430" fill="white"/>${phase===2?corridor:""}</mask>
    </defs>
    <rect width="720" height="430" fill="#eaf1f4"/>
    <rect width="720" height="430" fill="url(#squares)"/>
    <path d="${blue}" clip-path="url(#beforeCut)" fill="#183c57"/>
    ${phase?`<path d="${green}" fill="#247b70" clip-path="url(#afterCut)" mask="url(#pathway)"/>
      <path d="M0 ${seam}H720" stroke="#c2882d" stroke-width="3" stroke-dasharray="12 5"/>`:""}
    <path d="M360 153L183 0H537Z" fill="#4166d8" opacity=".22"/>
    <path d="M183 0L360 153 537 0" fill="none" stroke="#4166d8" stroke-width="2"/>
    <g stroke="#e47b34" stroke-width="2" fill="#f899352a" stroke-dasharray="6 4">${corridor}</g>
    <path d="M360 160V${end}m-9 -13 9 13 9 -13" stroke="#ec7a32" stroke-width="4" fill="none"/>
    <circle cx="360" cy="153" r="8" stroke="white" stroke-width="3" fill="#3658d6"/>
    <rect x="12" y="387" width="110" height="33" rx="5" fill="white"/>
    <path d="M24 398v10h40v-10" stroke="#183c57" stroke-width="2" fill="none"/>
    <text x="79" y="410" font-size="17" fill="#183c57">1 m</text>`;
  }
  function stairData(fixed){
    const plan=Plan.edition(50470,true,undefined,fixed);
    const stairs=plan.filter(b=>b.kind===Plan.finish.wood&&b.h===.037);
    const bridge=plan.find(b=>b.h===.23),first=stairs[0];
    const along=b=>b.x*first.s-b.z*first.c;
    const start=along(first)-first.l/2;
    return {stairs,step:along(stairs[1])-along(first),lip:along(bridge)+bridge.l/2-start,
      width:bridge.l,under:bridge.y-bridge.h/2};
  }
  function drawing(data,index){
    const {stairs,step,lip,width,under}=data;
    const level=stairs[index-1].y+stairs[index-1].h/2;
    const x=t=>153+t*67,y=h=>312-h*56;
    const distance=(index-1)*step+.08,center=x(distance);
    const overlap=distance-.185<=lip&&distance+.185>=lip-width;
    const room=under-level,hit=overlap&&room<1.87-1e-6,feet=y(level);
    const ink=hit?"#c24628":"#157460";
    const svg=`<rect width="720" height="346" fill="#e9f1f4"/>
      <path d="M0 312H720M0 ${y(3.15)}H720" stroke="#9cb8c3" stroke-dasharray="6 4"/>
      <path d="M0 312H153${stairs.map((b,i)=>"V"+y(b.y+b.h/2)+"H"+x((i+1)*step)).join("")}H720V346H0Z" fill="#233e55"/>
      ${stairs.map((b,i)=>`<path d="M${x(i*step)} ${y(b.y+b.h/2)}h${step*67}" stroke="#dcab65" stroke-width="3"/>`).join("")}
      <rect x="${x(lip-width)}" y="${y(3.15)}" width="${width*67}" height="${.23*56}" fill="#90582a"/>
      <path d="M${x(lip)} ${y(under)}V312" stroke="#b17c40" stroke-width="2" stroke-dasharray="5 4"/>
      <text x="${x(lip-width/2)}" y="${y(3.15)-12}" text-anchor="middle" fill="#734720" font-size="18">跨廊</text>
      <g transform="translate(${center},${feet})" stroke="${ink}" stroke-width="6" stroke-linecap="round">
        <circle cx="0" cy="-87" r="8" fill="${ink}"/>
        <path d="M0 -71V-37L-8 -4 M0 -37L9 -4 M-10 -46L-6 -66Q0 -74 6 -66L10 -46" fill="none"/>
        <rect x="-13" y="-104.72" width="26" height="104.72" fill="none" stroke-width="1.7" stroke-dasharray="5 4"/>
      </g>
      <text x="702" y="${y(3.15)-12}" text-anchor="end" font-size="18" fill="#244d63">二层 3.15 m</text>
      <text x="22" y="298" font-size="18" fill="#244d63">一层 0 m</text>`;
    const note=`第 ${index} 级高 ${fmt(level)} 米。`+(overlap?
      `桥下还剩 ${fmt(room)} 米，${hit?"头部会撞上跨廊。":"身体可以通过。"}`:"身体已离开跨廊投影范围。");
    return {svg,note,hit};
  }
  function draw(){
    function choices(data,fn,initial){
      const buttons=main.querySelectorAll("[data-"+data+"]");
      const choose=i=>{
        buttons.forEach(b=>b.setAttribute("aria-pressed",+b.dataset[data]===i));
        fn(i);
      };
      buttons.forEach(b=>b.onclick=()=>choose(+b.dataset[data]));
      choose(initial);
    }
    const renderPlan=planDrawing();
    choices("slice",i=>{
      $("shelf-plan").innerHTML=renderPlan(i);
      $("shelf-note").textContent=["主角面向上方，背后是原来的门口。蓝色区域是当前视野。","虚线以下换成新馆。注意橙色通路靠近箭头的位置，新构件侵入了旧通路。","沿旧侧的空隙挖出净空。比较箭头两边，刚才侵入通路的部分被切掉了。"][i];
    },1);
    const step=$("shelf-step"),models=[stairData(false),stairData(true)];
    let model;
    step.oninput=()=>{
      const {svg,note}=drawing(model,+step.value);
      $("shelf-stair").innerHTML=svg;
      $("shelf-room").textContent=note;
      $("shelf-level").textContent=step.value+" / 18";
      step.style.setProperty("--fill",100*(step.value-1)/17+"%");
    };
    choices("bridge",i=>{model=models[i];step.oninput();},0);
  }
  return {markup,draw,items,stairData,drawing,planDrawing};
})();
