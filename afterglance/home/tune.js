"use strict";
function installTuning(world,query){
  const run=world.run,p=run.settings,defaults={...p};
  const panel=document.createElement("aside");
  panel.id="tuning";
  panel.innerHTML=`
    <header><strong>${document.title}　/　生成参数</strong><button data-close>收起 H</button></header>
    <small>种子 ${run.seed}　·　下一轮生效</small>
    <div><button data-play></button><button data-step>单步 N</button><button data-view></button></div>
    <section></section>
    <label>允许遮挡区更新<input type="checkbox"></label>
    <footer></footer>
    <div><button data-reset>恢复默认</button><button data-copy>复制参数链接</button></div>`;
  document.body.append(panel);
  const el=s=>panel.querySelector(s);
  const fields=[
    ["period","更新间隔",.1,3,.01,n=>n.toFixed(2)+" 秒"],
    ["tries",world.extension?"大件尝试上限":"每轮最多尝试",world.extension?0:1,32,1,String],
    ["local","优先选近处",0,1,.01],
    ["structure","结构提案占比",0,1,.01],
    ["inhabit","家具提案中整屋重布置",0,1,.01],
    ["drafts","重布置候选数",1,12,1,String],
    ["temperature","温度倍率",0,4,.05,n=>n.toFixed(2)+" ×"]
  ];
  const render=[];
  if(world.extension){
    fields.unshift(["details","部件更新上限",0,6,1,String],["roomBias","大件优先选本房",0,1,.01]);
    el('[data-close]').title="按 H 切换";
  }
  for(const [key,name,min,max,step,format=n=>Math.round(n*100)+"%"] of fields){
    const label=document.createElement("label");
    label.innerHTML=name+'<output></output><input type="range">';
    el("section").append(label);
    const input=label.querySelector("input");
    Object.assign(input,{min,max,step});
    const update=()=>{
      p[key]=input.valueAsNumber;
      label.querySelector("output").textContent=format(p[key]);
    };
    input.oninput=update;
    const v=query.get(key);
    if(v&&Number.isFinite(+v))p[key]=+v;
    render.push(()=>{input.value=p[key];update();});
  }
  const cover=el('[type="checkbox"]');
  p.cover=query.get("cover")!=="0";
  cover.onchange=()=>p.cover=cover.checked;
  const sync=()=>{
    for(const f of render)f();
    cover.checked=p.cover;
  };
  sync();
  el("[data-reset]").onclick=()=>{Object.assign(p,defaults);sync();};
  el("[data-step]").onclick=()=>{world.paused=true;world.once=true;};
  el("[data-play]").onclick=()=>world.paused=!world.paused;
  el("[data-view]").onclick=()=>world.switchView();
  const copy=el("[data-copy]");
  copy.onclick=async()=>{
    const url=new URL(location.href);
    url.search="";
    const q=url.searchParams;
    q.set("seed",run.seed);q.set("tune","1");
    if(query.has("free"))q.set("free","1");
    if(world.extension?.split)q.set("split","1");
    if(world.observer)q.set("fly","1");
    if(world.paused)q.set("pause","1");
    for(const key in defaults)q.set(key,Number(p[key]));
    try{
      await navigator.clipboard.writeText(url.href);
      copy.textContent="已复制";
      setTimeout(()=>copy.textContent="复制参数链接",1400);
    }catch{prompt("复制参数链接",url.href);}
  };
  function toggle(open){
    panel.hidden=!open;
    if(open){
      document.exitPointerLock?.();
      world.releaseLook?.();
    }
  }
  el("[data-close]").onclick=()=>toggle(false);
  addEventListener("keydown",e=>{
    if(e.code==="KeyH"&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey)toggle(panel.hidden);
  });
  for(const type of ["pointerdown","mousemove"])panel.addEventListener(type,e=>e.stopPropagation());
  panel.addEventListener("keydown",e=>{
    if(["Space","ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.code))e.stopPropagation();
  });
  toggle(query.has("tune"));
  function refresh(){
    if(panel.hidden)return;
    el("[data-play]").textContent=world.paused?"继续 P":"暂停 P";
    el("[data-view]").textContent=world.observer?"回到玩家 C":"自由视角 C";
    const n=world.extension?.tallies;
    el("footer").textContent=n?`大件 ${run.edits} · 部件 ${n.edits} · 本房部件 ${n.same} · 两米内 ${n.close}`:
      "已更新 "+run.edits+" 次　·　其中靠遮挡 "+run.stats.occluded+" 次";
  }
  refresh();setInterval(refresh,150);
}
