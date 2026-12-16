"use strict";
// Small examples used in the essay. The text is readable in full with the defaults.
const essayFigures=(()=>{
  const ink="#314961",blueInk="#275cb1",rust="#ac492d",green="#22745f",ochre="#9e6317";
  const {box,circle,line,txt,group,concat}=drawings;
  const label=(x,y,t,c=ink,size=14)=>txt(x,y,t,size,c,550);
  const svg=(w,h,alt,draw)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${alt}">${draw}</svg>`;
  const check=(name,text,checked)=>`<label><input type="checkbox" name="${name}" ${checked?"checked":""}>${text}</label>`;
  const choose=(name,text,items,val)=>`<label>${text}<select name="${name}">${items.map(([v,t])=>`<option value="${v}" ${String(v)===String(val)?"selected":""}>${t}</option>`).join("")}</select></label>`;
  const key=(x,y)=>group(x,y,circle(-8,0,5,"none",ochre,3)+line(-2,0,12,0,ochre,3)+line(7,0,7,5,ochre,3)+line(12,0,12,4,ochre,3));
  function gapResult(gap){
    if(gap<40)return "抽屉还差 "+(40-gap)+" 厘米才能完全拉开。";
    if(gap<90)return "抽屉能拉开，剩下 "+(gap-40)+" 厘米，正面站不下。";
    return "抽屉拉开后还剩 "+(gap-40)+" 厘米，足够站人。";
  }
  function floorplan(gap,heading){
    // In this drawing one SVG unit represents one centimetre along the drawer axis.
    const edge=71+gap,ok=gap>=90,stroke=ok?green:rust;
    const table=group(edge,88,concat(2,j=>box(24,j?29:-47,32,18,"#e2d2b9",5,"#af9772"))+
      box(0,-32,80,64,"#f2e5cc",6,"#aa8960")+label(40,5,"餐桌","#80582d"));
    const walls=`<path d="M132 158H14V16H318V158H185" stroke="#6c7d8e" fill="none" stroke-width="4"/>
      <path d="M132 158H185" fill="none" stroke="#98a6b2" stroke-width="1.4" stroke-dasharray="4 3"/>
      <path d="M318 49V125" stroke="white" stroke-width="6"/>`+
      line(316,49,316,125,"#6cacc6")+line(320,49,320,125,"#6cacc6");
    const cabinet=box(17,44,54,88,"#e2e9ee",2,"#879baa")+label(44,81,"矮柜")+key(44,101);
    const person=ok?circle(136,88,24,"#d4e8e1",green,1.4)+label(136,93,"人",green,15):"";
    const dim=line(71,31,edge,31,stroke,1.5)+line(71,26,71,36,stroke)+line(edge,26,edge,36,stroke);
    const drawer=box(71,59,Math.min(gap,40),58,ok?"#c9e8dd":"#fae3d6",1,stroke)+
      line(67+Math.min(gap,40),80,67+Math.min(gap,40),96,stroke,2.5);
    const blocked=gap>=40?"":box(edge,59,40-gap,58,"#da785d",0,rust);
    return svg(332,170,heading+"，桌柜间距 "+gap+" 厘米。"+gapResult(gap),
      walls+dim+cabinet+person+drawer+table+blocked)+
      `<span class="plan-label">${heading} · ${gap} 厘米</span>`;
  }
  // Search states are (room, hasKey). Acquiring the key is a separate edge.
  function findPath(keyRoom,bypass,allowPickup){
    const pending=[{room:0,held:false,path:["厨房"]}],seen=new Set();
    const names=["厨房","客厅","书房"];
    for(const {room,held,path} of pending){
      if(room===2)return path;
      const id=room*2+Number(held);
      if(seen.has(id))continue;
      seen.add(id);
      if(allowPickup&&!held&&room===keyRoom)pending.push({room,held:true,path:[...path,"取钥匙"]});
      const neighbors=room===0?(bypass?[1,2]:[1]):held?[0,2]:[0];
      for(const to of neighbors)pending.push({room:to,held,path:[...path,to===2&&room===0?"侧门进书房":names[to]]});
    }
    return [];
  }
  function graph(s){
    const path=findPath(s.keyRoom,s.bypass,true),avoids=findPath(s.keyRoom,s.bypass,false);
    const result=!path.length?"书房锁着，唯一的钥匙也在里面。搜索停在客厅。":
      path.join(" → ")+(avoids.length?"。禁用取钥匙动作，仍有路可走。":"。禁用取钥匙动作后，书房就到不了。");
    const edge=s.bypass?"#218365":"#c7d2df";
    const drawing=`<path d="M60 63V19H420V63" stroke="${edge}" stroke-width="2.5" fill="none" stroke-dasharray="${s.bypass?"none":"5 5"}"/>`+
      box(183,4,114,30,"#fafbfd",4)+label(240,25,s.bypass?"侧门开着":"侧门封闭",s.bypass?green:"#657289",16)+
      line(60,85,420,85,"#708298",2.5)+
      concat(3,j=>group(60+180*j,85,box(-48,-25,96,50,j===2?"#faeee1":"#edf3f9",5,j===2?"#d8b18e":"#99afc6")+
        label(0,6,["厨房","客厅","书房"][j],ink,17)+(s.keyRoom===j?key(0,41):"")))+
      box(316,78,28,21,"#b66a33",4)+`<path d="M322 78v-6a8 8 0 1 1 16 0v6" fill="none" stroke="#b66a33" stroke-width="3"/>`+circle(330,87,2.7,"white");
    return svg(480,140,"厨房通客厅，客厅通向上锁的书房。"+result,drawing)+`<p class="fig-readout">${result}</p>`;
  }
  const compatible=(a,b)=>Math.abs(a-b)===1||(a===b&&a!==1);
  // 0 = wood, 1 = transition strip, 2 = stone. Both boundary tiles are fixed.
  function finishTiles(pick){
    const stock=pick===-1?[0,2]:[0,1,2];
    const a=stock.filter(k=>compatible(0,k)),b=stock.filter(k=>compatible(k,2));
    const first=pick===-1?0:pick,remaining=b.filter(k=>compatible(first,k));
    return {a,b,first,remaining};
  }
  function tiles(s){
    const {a,b,first,remaining}=finishTiles(s.pick);
    const name=id=>["木板","压条","石砖"][id],cell=items=>`<span class="tile-${items.length===1?items[0]:"any"}">${items.length?items.map(name).join(" / "):"无解"}</span>`;
    const row=(x,y)=>`<div class="tile-row">${cell([0])}${cell(x)}${cell(y)}${cell([2])}</div>`;
    const outcome=remaining.length?`第一格用${name(first)}，第二格只剩${name(remaining[0])}。`:"木板和石砖会直接相接。缺少压条，两个固定端点无法接通。";
    return `<div class="tile-demo"><div class="tile-labels"><span>固定</span><span>第一格</span><span>第二格</span><span>固定</span></div>
      ${row(a,b)}<div class="tile-arrow" aria-hidden="true">↓</div>${row([first],remaining)}</div>
      <p class="fig-readout">${outcome}</p>`;
  }
  const places=[{name:"柜子前",space:60,steps:2,light:2},{name:"南窗下",space:120,steps:5,light:5},{name:"北墙边",space:95,steps:3,light:3}];
  function compare(s){
    const options=places.map((p,i)=>{
      const reasons=[];
      if(p.space<s.need)reasons.push("少 "+(s.need-p.space)+" 厘米");
      if(i===1&&s.mirror)reasons.push("镜中可见");
      return {...p,reasons};
    });
    const score=p=>s.prefer==="light"?p.light:-p.steps;
    const valid=options.filter(p=>!p.reasons.length).sort((a,b)=>score(b)-score(a));
    return {options,winner:valid[0]};
  }
  function selection(s){
    const {options,winner}=compare(s);
    const result=winner?"选择"+winner.name+"。"+(options.filter(p=>!p.reasons.length).length===1?"只有这里通过了全部检查。":s.prefer==="light"?"在可用的位置中，这里采光最好。":"在可用的位置中，从这里去厨房最近。"):
      "三个新位置都被排除了。保留东窗前的原位，柜前仍有 120 厘米。";
    return `<table class="essay-table"><thead><tr><th>新位置</th><th>柜前空地</th><th>到厨房</th><th>采光</th><th>判断</th></tr></thead>
      <tbody>${options.map(p=>`<tr class="${p===winner?"picked":""}"><th>${p.name}</th><td>${p.space} cm</td><td>${p.steps} 步</td><td>${p.light} 分</td><td>${p.reasons.join("、")||(p===winner?"选用":"可用")}</td></tr>`).join("")}</tbody></table>
      <p class="fig-readout">${result}</p>`;
  }
  const figures={
    drawer:{
      initial:{gap:30},title:"图 1　同一个客厅，只有餐桌移动了",
      controls:s=>`<label class="gap-control">移动餐桌<input name="gap" type="range" min="20" max="140" step="5" value="${s.gap}" style="--fill:${(s.gap-20)/1.2}%" aria-label="回来后餐桌与矮柜的间距，厘米"></label>`,
      render:s=>`<div class="plan-pair"><div>${floorplan(120,"离开前")}</div><div>${floorplan(s.gap,"回来后")}</div></div>
        <p class="fig-readout">抽屉拉出要 40 厘米，人站在前面再占 50 厘米。<br>${gapResult(s.gap)}</p>`
    },
    route:{
      initial:{keyRoom:2,bypass:false},title:"图 2　钥匙与侧门怎样改变可行路线",
      controls:s=>choose("keyRoom","钥匙在",[[1,"客厅"],[2,"书房"]],s.keyRoom)+check("bypass","打开厨房到书房的侧门",s.bypass),
      render:graph
    },
    tiles:{
      initial:{pick:0},title:"图 3　从两端排除候选，再从第一格向右推",
      controls:s=>choose("pick","试一种铺法",[[0,"第一格铺木板"],[1,"第一格放压条"],[-1,"撤走全部压条"]],s.pick),
      render:tiles
    },
    belief:{
      title:"图 4　两人看到的经过不同",
      render:()=>`<table class="essay-table"><thead><tr><th>时间</th><th>发生的事</th><th>小林认为钥匙在哪儿</th></tr></thead>
        <tbody><tr><th>14:00</th><td>你当着小林的面把钥匙放进抽屉</td><td>抽屉里</td></tr>
        <tr><th>14:05</th><td>小林离开，你取走钥匙</td><td>仍在抽屉里</td></tr>
        <tr><th>14:10</th><td>小林回来，拉开抽屉</td><td>被挪走了，去向未知</td></tr></tbody></table>`
    },
    selection:{
      initial:{need:90,mirror:false,prefer:"near"},title:"图 5　先排除不合格的位置，再按偏好选",
      controls:s=>choose("need","所需净空",[[60,"侧身 60 厘米"],[90,"正面 90 厘米"],[110,"搬箱 110 厘米"]],s.need)+
        choose("prefer","优先", [["near","离厨房近"],["light","采光好"]],s.prefer)+check("mirror","镜中能看见南窗下",s.mirror),
      render:selection
    }
  };
  const states={};
  function markup(key){
    const f=figures[key];
    const state=states[key]??={...f.initial};
    return `<figure class="essay-figure fig-${key}" data-figure="${key}">
      <figcaption>${f.title}</figcaption><div class="diagram" aria-live="polite">${f.render(state)}</div>
      ${f.controls?`<div class="figure-inputs">${f.controls(state)}</div>`:""}</figure>`;
  }
  function update(e){
    const el=e.target,figure=el.closest("[data-figure]");
    if(!figure||!el.name)return;
    const id=figure.dataset.figure,state=states[id];
    if(el.type==="range")el.style.setProperty("--fill",(el.value-el.min)/(el.max-el.min)*100+"%");
    state[el.name]=el.type==="checkbox"?el.checked:typeof state[el.name]==="number"?+el.value:el.value;
    figure.querySelector(".diagram").innerHTML=figures[id].render(state);
  }
  return {markup,update,findPath,finishTiles,compare,gapResult,figures};
})();
