"use strict";
// Replay the game's actual proposals. A counterfactual yaw or temperature
// changes the decision for one move, preserving the recorded trajectory.
const roomsReport=(()=>{
  const items=[["rooms","身后的门去了哪里"],["moves","转动视锥，重放改建"],["heat","温度怎样改变决定"],["trials","三组对照与局限"]];
  const link=(file,label)=>`<a href="afterglance/rooms/${file}" target="_blank" rel="noopener">${label||file}</a>`;
  const play=link("index.html?seed=389","进入《移间》");
  const markup=plate=>`<article class="essay fold-report" aria-label="移间实验报告">
    <section id="fold-rooms">
      <div class="fold-kicker"><span>《移间》　/　室内平面生成</span>${play}</div>
      <h1 tabindex="-1">一间屋子，能悄悄换个出口吗？</h1>
      <p class="fold-lead">你正看着窗边的长椅。身后，一间房关掉了侧门，又在尽头开了道门。拖动白线看那两面墙，再切到正前方，检查你一直看着的部分。</p>
      ${plate}
      <p class="fold-method">种子 389，固定 16∶9 机位，约 3.83 秒内提出 26 次修改，采纳 8 次。相机只在取图时朝后，程序始终按朝前的视锥保护场景。实景和线框来自同一份 Three.js 网格。</p>
      <p>试走时单击画面，WASD 移动，鼠标转头。<strong>M 打开实时平面图，P 暂停或恢复改建，N 暂停并试下一轮。</strong>按 V 看线框，Esc 释放鼠标。触屏双击右上角切换平面图，双击左上角暂停或恢复。${link("index.html?seed=389&map&pause","从暂停的调试画面开始")}。</p>
      <h3>把房间写成四个数</h3>
      <p>早期原型把门放在固定格子之间。<a href="#report/join">《错页馆》</a>把两套建筑沿平面接起来，偶尔会留下半截书架。这次只保留一张随时可以改的平面图。每间房记下西、北、东、南四条边的位置，两间房接触的那段边就是共墙。每扇门再记下墙的方向、位置和开口两端。</p>
      <p>开局从一个空外框开始。程序反复选面积最大的房间，在它能容纳的范围内抽一个实数放隔墙。沿共墙给相邻房间开门，连通全楼后再做 360 次局部尝试。进入游戏时，程序选一扇已有的门，把视点放在门前。</p>
      <p>这套表示有个好处。要把一堵墙挪 23 厘米，只要把共用它的几间房的边界一起挪过去，重新计算相邻关系。墙端滑过另一个丁字路口时，原先隔开的两间房就有机会共用一堵墙。</p>
    </section>
    <section id="fold-moves">
      <h2 tabindex="-1"><span>02</span>同一次改建，换个朝向会怎样？</h2>
      <p>下面重放开头的八次改建。选「换出口」，把朝向转到 180°，观察下方提示。再把朝向归零，切到「分房」，看右侧那间大屋怎样多出一道隔墙。</p>
      <figure class="fold-diagram room-replay">
        <figcaption>平面图沿用游戏的 M 键视图。滑动朝向只复查当前这一步，前面的历史保持原样。</figcaption>
        <canvas id="room-map" width="960" height="780" role="img" aria-label="带视锥和本次墙体差异的平面图"></canvas>
        <div class="fold-key"><span style="--key:#4989db">视锥保护区</span><span style="--key:#22b990">新增墙段</span><span style="--key:#fa8145">拆去的墙段</span></div>
        <div class="fold-toolbar"><div role="group" aria-label="选择改建记录">
          <button data-move="0">开局</button><button data-move="4">换出口</button><button data-move="6">分房</button><button data-move="7">移墙</button>
        </div></div>
        <label class="fold-range">改建进度<input type="range" id="room-step" min="0" max="8" value="4"><output id="room-step-value" for="room-step"></output></label>
        <label class="fold-range">观察朝向<input type="range" id="room-yaw" min="0" max="360" step="5" value="0"><output id="room-yaw-value" for="room-yaw"></output></label>
        <div class="fold-result" id="room-readout" role="status"></div>
      </figure>
      <p>第 4 次改建在同一步里封一扇门、开另一扇门。第 6 次把一间约 6.34 × 5.18 米的房间分成两间，在新墙上开门。第 7 次，左下角四间房共用的墙从 4.01 米滑到 5.18 米。房数可以变，边界可以移，连通关系也可以单独改。</p>
      <h3>三条硬约束</h3>
      <p><strong>尺寸。</strong>房间短边至少 2.35 米，面积在 8 到 88 平方米之间，长短边之比最多 3.85。开口至少预留 1.03 米，两端各留 54 厘米安放门框和转角。新墙落在旧门洞中间，这次修改就作废。这些数值是本次原型的设计参数。</p>
      <p><strong>通路。</strong>把房间画成点、门画成线。从一间房沿着门向外找，必须能到达所有房间。柜子和长椅沿实墙摆放，预留转角和进门的位置。检查路线时，再让半径 25 厘米的角色走过门洞。</p>
      <p><strong>视野。</strong>找出旧图里会消失的构件、新图里会出现的构件。两组都要检查，包括门套、柜子、地毯和吊灯。只要包围盒碰到这一帧或上一帧的视锥，或者进入脚边 1.05 米的保护圈，就放弃整次修改。蓝色区域把不同高度的保护范围投到地面，隔着墙也生效。</p>
      <details><summary>为什么改个门，整面墙都可能被保护？</summary>
        <p>一扇门的位置决定两边还剩多长的实墙，进而决定那里能否放得下柜子。程序把这段共墙、门框和两侧家具一起检查。图上彩色线只标明实墙增减的部分，实际检查范围会更大。改房间尺寸时，地面、天花和吊灯也随整间房参与检查。</p>
        <p>通过检查后，未受影响的网格继续留在场景里。程序只替换有变化的部分，并同步更新碰撞体。光照按固定的空间坐标、局部材质和当前画面计算，背后新增的灯只影响它所在的局部构件。</p>
      </details>
    </section>
    <section id="fold-heat">
      <h2 tabindex="-1"><span>03</span>为什么容许一次变差？</h2>
      <p>把一间房拆为两间，第一步可能多出一个单出口房间。第二步给它开一扇侧门，才有机会形成环路。每一步都要求立刻变好，第一步就可能被否决。</p>
      <p>程序给满足硬约束的方案算一个代价 E，越低越好。它把房间形状、门的位置和宽度、全楼通行、房间密度四项相加。形状一项允许两种选择，接近方形的普通房间和狭长的走廊各算一次，取较小的代价。通行一项会惩罚单出口、绕行和过密的门。</p>
      <p>记 <code>ΔE = 新代价 − 旧代价</code>。当 ΔE 小于或等于零时，直接采纳。代价升高时，抽一个 0 到 1 之间的随机数 u，和 <code>p = exp(−ΔE / T)</code> 比较。只要 u 小于 p，这一步也能通过。温度 T 越高，越愿意接受变差的方案。</p>
      <figure class="fold-diagram room-heat">
        <figcaption>取同一次提案和同一个随机数，只改温度。试试把「开门」的温度从 0.66 降到 0.60。</figcaption>
        <div class="fold-toolbar"><div role="group" aria-label="选择提案"><button data-offer="7">开门</button><button data-offer="10">合并</button><button data-offer="13">换出口</button></div></div>
        <svg id="room-curve" viewBox="0 0 620 248" role="img" aria-label="采纳概率随温度变化，虚线标记本次抽到的随机数"></svg>
        <div class="fold-key"><span style="--key:#285ccb">采纳概率 p</span><span style="--key:#c3652b">本次随机数 u</span></div>
        <label class="fold-range">温度 T<input id="room-temp" type="range" min="0" max="2" step=".01" value=".66"><output id="room-temp-value" for="room-temp"></output></label>
        <div class="fold-result" role="status" id="room-choice"></div>
      </figure>
      <p>第 7 个提案开了一扇偏向墙角的门。门洞一项增加 0.88，通行一项增加 0.86。默认温度下，采纳概率只有 7.14%，这次恰好抽到 6.53%。两次提案之后，程序又关掉这扇门，把出口挪到了另一面墙上。</p>
      <pre><code>每隔 0.47 秒，最多试 16 次
    从当前平面提出一次改动
    尺寸、门框、连通性、视野、脚下逐项检查
    任一项失败，就试下一份草稿
    ΔE = 草稿代价 − 当前代价
    若 ΔE ≤ 0 或 随机数 &lt; exp(−ΔE / 0.66)
        一起更新平面、网格和碰撞体
        结束这一轮</code></pre>
      <p class="fold-method">这里借用了 Metropolis 的接受规则。拆分、合并和移墙各有自己的抽取方式，正反方向的提案概率可能不同。程序把它用作局部搜索，结果适合比较改建行为，出现频率缺少严格的目标分布保证。</p>
    </section>
    <section id="fold-trials">
      <h2 tabindex="-1"><span>04</span>把温度关掉，再把评分关掉</h2>
      <p>取种子 0 到 31，每个种子用同一份预热完成的平面、同一台静止相机。每组每座楼试 240 次，共 7,680 个提案，失败也算一次。下表中改建次数是总数，后三列是最终平面的平均值。</p>
      <figure class="room-study">
        <table><thead><tr><th>策略</th><th>改建<br>次数</th><th>单出口<br>房间数</th><th>平均<br>过门数</th><th>代价 E</th></tr></thead>
          <tbody><tr><th>只降或持平</th><td>493</td><td>0.56</td><td>3.58</td><td>15.00</td></tr>
          <tr><th>温度 0.66</th><td>1,317</td><td>0.97</td><td>3.64</td><td>16.61</td></tr>
          <tr><th>仅硬约束</th><td>1,710</td><td>1.44</td><td>3.33</td><td>26.05</td></tr></tbody>
        </table>
        <figcaption>对每个平面，取所有不同房间对之间最少穿过的门数，再算平均值。每组保留相同的几何与视野检查。</figcaption>
      </figure>
      <p>默认温度采纳了 631 次代价升高的修改。比起只接受持平或改善，它多做了 824 次改建。与仅用硬约束相比，它平均少了 0.47 间单出口房间，但两间房之间平均多过 0.31 道门。要是只看总分，很容易漏掉绕路的代价。</p>
      <h3>画面稳定，回去的路还记得吗？</h3>
      <dl class="fold-numbers"><div><dt>13,459</dt><dd>固定机位下逐次核对的正前三角面</dd></div>
        <div><dt>11,739</dt><dd>449 个平面状态中试走的门洞</dd></div></dl>
      <p>前一项逐个比较位置、法线、材质和局部参数。再用 12 个种子移动、转头和俯仰，同时检查前后两帧。后一项让角色从一间房的中心走到门前，穿过门框，再走到另一间房的中心。每次测试都在同一张静止平面上走完。</p>
      <p><strong>试玩观察。</strong>穿过木门走向窗边的长椅，回头仍能看见完整的门套、踢脚线和墙角。原路返回却可能走到实墙前。重放<a href="#report/moves">第 4 次改建</a>就能看到原因，全楼仍然连通，原先的侧门已经消失。</p>
      <p>这版只处理单层、直角墙和固定外框。受保护的房间越多，改建越容易集中到门洞。1,317 次改建中，727 次只调整了既有门洞，整面隔墙转向只有 7 次。室内的熟悉感还需要试玩者判断，表中的分数只反映写进程序的偏好。</p>
      <h3>复现与下一次验证</h3>
      <p>${link("index.html?seed=389&map&pause","打开种子 389 的暂停画面")}，把窗口设为 16∶9，保持初始朝向，按四次 N，再转身。画幅或转头时机变化时，视锥会改变这串结果。也可以${link("index.html","随机生成另一座建筑")}。</p>
      <p>从 ${link("plan.js")} 里的 <code>proposal</code>、<code>inspect</code> 和 <code>attempt</code> 看提案、评分和采纳。${link("build.js")} 负责建模，${link("game.js")} 负责更新与行走，${link("map.js")} 画出调试平面。项目根目录运行下方命令可重做对照和通行检查。</p>
      <pre><code>node afterglance/rooms/check.cjs</code></pre>
      <p><strong>待验证的猜想。</strong>给刚刚穿过的门增加一笔随时间衰减的拆除代价，可能让玩家更容易循原路回来。可以让两组玩家沿同一段路线走三个房间，再记录返回起点的用时和途中发生的改建次数。</p>
      <footer><a href="#report/library">回看《错页馆》的拼接</a><a href="#report/rooms">回到实景对照</a></footer>
    </section>
  </article>`;

  function replay(){
    const chain=new Rooms.Chain(389),g=Rooms.sight(chain.start.x,chain.start.z);
    const frames=[{s:chain.s,attempt:0}],offers=[];
    for(let i=1;i<=26;i++){
      const before=chain.s,move=chain.try([g,g]);
      offers[i]={before,move};
      if(!move.reason)frames.push({s:chain.s,attempt:i,change:move.change,op:move.op});
    }
    return {frames,offers,g};
  }
  const verbs={door:"调整门洞",open:"开门",swap:"更换出口",slide:"平移共墙",split:"拆分房间",merge:"合并房间"};
  function review(data,index,angle){
    const f=data.frames[index],g=Rooms.sight(data.g.x,data.g.z,-angle*Math.PI/180);
    const blocked=index>0&&!!Rooms.guard(f.change,[g]);
    const s=blocked?data.frames[index-1].s:f.s;
    const decision=blocked?"保护范围与改动相交，保留上一步。彩线标出被否决的提案。":"保护范围以外，采纳本次改建。";
    const note=(index?`第 ${f.attempt} 个提案，${verbs[f.op]}。${decision}`:"站在白色标记处，面向图的上方为 0°。")+` 当前有 ${s.rs.length} 间房、${s.doors.length} 扇门。`;
    return {g,s,note,blocked,history:index?[{change:f.change,alpha:1}]:[]};
  }
  function chart(move,t){
    const y=p=>214-p*187,x=v=>60+268*v,p=Rooms.chance(move.delta,t);
    const coords=Array.from({length:161},(_,i)=>x(i/80)+","+y(Rooms.chance(move.delta,i/80))).join(" ");
    const percent=n=>(100*n).toFixed(2)+"%";
    const svg=`<g font-family="system-ui" font-size="18" fill="#52657a">
      ${[0,.5,1].map(k=>`<path stroke="#c8d5df" d="M60 ${y(k)}h536"/><text x="54" y="${y(k)+6}" text-anchor="end">${k*100}%</text>`).join("")}
      ${[0,.5,1,1.5,2].map(k=>`<text x="${x(k)}" y="240" text-anchor="middle">${k}</text>`).join("")}
      <polygon points="60,214 ${coords} 596,214" fill="#326ad516"/>
      <polyline points="${coords}" stroke="#285ccb" stroke-width="4" fill="none"/>
      <path d="M60 ${y(move.u)}h536" stroke="#c3652b" stroke-width="3" stroke-dasharray="8 6"/>
      <path d="M${x(t)} 214V${y(p)}" stroke="#285ccb" stroke-width="2"/>
      <circle cx="${x(t)}" cy="${y(p)}" r="7" fill="#285ccb" stroke="white" stroke-width="2"/>
      </g>`;
    const note=`代价增加 ${move.delta.toFixed(3)}。采纳概率 ${percent(p)}，抽到 ${percent(move.u)}，${move.u<p?"采纳":"放弃"}这次${verbs[move.op]}。`;
    return {svg,note,p};
  }
  function draw(){
    const data=replay();
    const step=$("room-step"),angle=$("room-yaw"),temp=$("room-temp");
    const tabs=main.querySelectorAll("[data-move]"),modes=main.querySelectorAll("[data-offer]");
    function output(el,value){
      $(el.id+"-value").textContent=value;
      el.setAttribute("aria-valuetext",value);
      el.style.setProperty("--fill",100*el.value/el.max+"%");
    }
    function show(){
      const index=+step.value,r=review(data,index,+angle.value);
      tabs.forEach(b=>b.setAttribute("aria-pressed",+b.dataset.move===index));
      output(step,index+" / 8");output(angle,angle.value+"°");
      RoomMap.draw($("room-map"),r.s,r.g,r.history);
      $("room-readout").textContent=r.note;
    }
    let offer=7;
    function decide(){
      modes.forEach(b=>b.setAttribute("aria-pressed",+b.dataset.offer===offer));
      output(temp,(+temp.value).toFixed(2));
      const plot=chart(data.offers[offer].move,+temp.value);
      $("room-curve").innerHTML=plot.svg;$("room-choice").textContent=plot.note;
    }
    tabs.forEach(b=>b.onclick=()=>{step.value=b.dataset.move;show();});
    modes.forEach(b=>b.onclick=()=>{offer=+b.dataset.offer;decide();});
    step.oninput=angle.oninput=show;temp.oninput=decide;show();decide();
  }
  return {items,markup,replay,review,chart,draw};
})();
