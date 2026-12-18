"use strict";
const $=id=>document.getElementById(id);
const html=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const button=(action,img,name,extra="")=>'<button type="button" class="icon-only '+extra+'" data-action="'+action+'" aria-label="'+name+'" title="'+name+'">'+icon(img)+'</button>';
const main=$("main"), modal=$("modal"), search=$("search");
document.querySelectorAll("[data-icon]").forEach(el=>el.innerHTML=icon(el.dataset.icon));
const visited = new Set();
const sessions = new Map();
let storage=true;
try {
  const saved=JSON.parse(localStorage.getItem("pcg-lab-learned-v1")||"[]");
  experiments.filter(s=>saved.includes(s.id)).forEach(s=>visited.add(s.id));
} catch { storage=false; }
let active=experiments[0],page="lab",chapter=1,release=()=>{},current=null;
let expanded=new Set([1]);
function progress() {
  $("progress").innerHTML='<span class="ring" style="--part:'+visited.size/experiments.length*360+'deg"></span><span class="p-label">实验进度</span><b>'+visited.size+' <span>/ '+experiments.length+'</span></b>';
  $("progress").setAttribute("aria-label","实验进度，已学会 "+visited.size+" 个，共 "+experiments.length+" 个");
  const marked=visited.has(active.id);
  if($("mark")){
    $("mark").innerHTML=icon("done",18)+(marked?"已学会":"标记学会");
    $("mark").setAttribute("aria-pressed",marked);
  }
}
function link(s) {
  return '<a class="lesson" '+(page==="lab"&&active===s?'aria-current="page"':'')+' href="#lab/'+s.id+'">'+
    (visited.has(s.id)?icon("done",15):'<span class="dot"></span>')+s.name+'</a>';
}
function sidebar() {
  const query=search.value.trim().toLowerCase(),notesMode=page==="notes";
  if(page==="essay"||page==="report"){
    const report=page==="report";
    $("directory").textContent=report?"报告目录":"综述目录";
    search.placeholder=report?"搜索实验报告":"搜索综述正文";
    search.setAttribute("aria-label",search.placeholder);
    document.querySelector('[data-action="expand"]').hidden=true;
    $("chapters").innerHTML=report?foldReport.directory(query):essayDirectory(query);
    return;
  }
  $("directory").textContent=notesMode?"专题目录":page==="terms"?"按主题浏览":"实验目录";
  search.placeholder=notesMode?"搜索图解和原文":page==="terms"?"搜索中英文术语":"搜索实验";
  search.setAttribute("aria-label",search.placeholder);
  if(page==="terms"){
    document.querySelector('[data-action="expand"]').hidden=true;
    $("chapters").innerHTML=termDirectory(query);
    return;
  }
  let content="";
  chapters.forEach(([name,img],k)=>{
    const id=k+1,selected=id===chapter&&page!=="terms";
    const heading=icon(img,19)+'<span>'+name+'</span>';
    if(notesMode) {
      const item=guide[k];
      const inGuide=[name,item.title,item.concept,item.lead,...item.steps.flat(),...item.quiz.flat()].join(" ").toLowerCase().includes(query);
      const groups=noteGroups(id);
      const hit=query?groups.findIndex(g=>[g.name,...g.lines].join(" ").toLowerCase().includes(query)):-1;
      for(const source of [false,true]){
        if(source?hit<0:!inGuide)continue;
        const dest="#notes/"+id+(source?"/read/"+hit:"");
        const sub=source?"原文 · "+groups[hit].name:item.concept;
        const currentLink=selected&&(!source||!inGuide);
        content+='<a class="group guide-link '+(currentLink?"selected":"")+'" '+(currentLink?'aria-current="page"':'')+' href="'+dest+'">'+icon(img,19)+'<span>'+name+'<small>'+html(sub)+'</small></span></a>';
      }
      return;
    }
    const matched=experiments.filter(s=>s.chapter===id&&[name,notes[k].file,s.name,s.en,s.aliases||"",s.question].join(" ").toLowerCase().includes(query));
    if(!matched.length)return;
    const open=expanded.has(id)||!!query;
    content+='<section><button class="group '+(selected?"selected":"")+'" aria-expanded="'+open+'" data-chapter="'+id+'">'+heading+icon(open?"down":"right",16)+'</button>'+
      (open?'<div class="sublist">'+matched.map(link).join("")+'</div>':"")+'</section>';
  });
  $("chapters").innerHTML=content||'<p class="empty">没有匹配内容，试试“地图”。</p>';
  const toggle=document.querySelector('[data-action="expand"]');
  toggle.hidden=notesMode||!!query;
  toggle.innerHTML=icon(expanded.size===chapters.length?"fold":"openAll",16);
  toggle.title=expanded.size===chapters.length?"收起全部章节":"展开全部章节";
  toggle.setAttribute("aria-label",toggle.title);
}
function showDialog(title,body) {
  current?.pause();
  modal.innerHTML='<div class="dialog-head"><h2 id="dialog-title">'+title+'</h2>'+button("close","close","关闭")+'</div>'+body;
  if(!modal.open)modal.showModal();
}
function fieldMarkup(f) {
  const key=f.key, id="field-"+key;
  const help='<button class="field-help" data-tip="'+key+'" aria-label="了解'+f.name+'">'+icon("help",15)+'</button>';
  let body="";
  if(f.type==="seed")body='<div class="seed-field"><input id="'+id+'" type="number" inputmode="numeric" min="0" max="999999" value="'+f.value+'">'+button("dice","dice","换一个随机种子")+'</div>';
  if(f.type==="range")body='<input id="'+id+'" type="range" value="'+f.value+'" min="'+f.min+'" max="'+f.max+'" step="'+f.step+'">';
  if(f.type==="choice")body='<div class="select"><select id="'+id+'">'+f.options.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join("")+'</select>'+icon("down",16)+'</div>';
  return '<div class="field"><div class="field-label"><label for="'+id+'">'+f.name+'</label>'+help+
    (f.type==="range"?'<output id="value-'+key+'" for="'+id+'"></output>':"")+'</div>'+body+'</div>';
}
function experiment(s) {
  const terrain=!!s.views;
  const viewTabs=terrain?'<div class="views">'+s.views.map(([img,text],i)=>'<button data-view="'+i+'" aria-pressed="'+(i===0)+'">'+icon(img,16)+text+'</button>').join("")+'</div>':"";
  const zoom=terrain?'<div class="zoom">'+button("in","plus","放大")+button("out","minus","缩小")+button("focus","focus","还原视角")+'</div>':"";
  const detail=terrain?"拖动旋转 · 滚轮缩放 · 点选查看高度":s.cue||"";
  main.innerHTML='<div class="title-row"><div><div class="headline"><h1>'+s.name+'</h1><span class="english">'+s.en+'</span></div><p>'+s.question+'</p></div><button id="mark" data-action="mark"></button></div>'+
    '<div class="lab-layout"><section class="viewer" id="viewer" aria-label="交互演示"><div id="stage" class="stage '+(terrain?"terrain":"")+'">'+
    '<canvas id="display" role="img" aria-label="'+s.name+'动画"></canvas>'+viewTabs+button("full","full","放大演示","fullscreen")+zoom+
    (detail?'<div id="cue" class="cue">'+icon(terrain?"mouse":"pointer",16)+'<span>'+detail+'</span></div>':"")+
    '</div>'+
    '<div class="transport">'+button("play","play","播放演示","play")+button("prev","prev","上一步")+button("next","next","下一步")+
    '<input type="range" id="timeline" min="0" value="0" step="1" aria-label="演示步骤"><span id="step-n"></span>'+
    '<div class="select speed"><select id="speed" aria-label="播放速度"><option value=".5">0.5×</option><option selected value="1">1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select>'+icon("down",15)+'</div></div>'+
    '<div class="caption" id="caption" aria-live="polite"></div></section>'+
    '<section class="settings"><div class="panel-head"><h2>'+icon("sliders",19)+'参数调节</h2><button data-action="reset">'+icon("reset",16)+'重置</button></div>'+
    '<div class="fields">'+s.fields.map(fieldMarkup).join("")+'</div>'+
    (s.sound?'<button class="sound" data-action="sound">'+icon("sound",18)+'试听合成音</button>':"")+
    '<div class="hint"><h3>'+icon("bulb",18)+'试一试</h3><p>'+s.hint+'</p></div></section></div>'+
    '<section class="learn"><div class="tabs">'+[["book","原理讲解"],["code","伪代码"],["quiz","随堂小测"]].map(([img,title],i)=>'<button data-tab="'+i+'" aria-pressed="'+(i===0)+'">'+icon(img,18)+title+'</button>').join("")+
    '<a href="#notes/'+s.chapter+'">'+icon("notebook",17)+'本章图解</a></div><div id="detail"></div></section>';
  const next=experiments[experiments.indexOf(s)+1];
  if(s.id==="turn")main.insertAdjacentHTML("beforeend",'<div class="continue"><a href="#report">'+icon("book",17)+'《折界》实验报告</a><span>墙角还在画面里，墙的另一半怎样长出一条路？拖动实景对照图，跟着一个采样点读到三角面。</span></div>');
  if(next)main.insertAdjacentHTML("beforeend",'<div class="continue"><a href="#lab/'+next.id+'">'+icon("flask",17)+'下一个实验　'+next.name+'</a><span>'+next.question+'</span></div>');
  const canvas=$("display"), c=canvas.getContext("2d"),stage=$("stage"),timeline=$("timeline"),viewer=$("viewer");
  const $action=a=>viewer.querySelector('[data-action="'+a+'"]');
  const initView={angle:.68,tilt:.46,zoom:1,mode:0};
  let view={...initView}, params={}, sim,index=0,playing=false,request=0,started=0,hoverTip,choiceIndex=-1;
  let selected=null,preview=true,activeTab=0,clip=null;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  function draw(t=0) {
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    const dpr=Math.min(devicePixelRatio||1,2);
    const cw=Math.round(w*dpr),ch=Math.round(h*dpr);
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cw,ch);
    const available=s.cue?h-20:h;
    const scale=terrain?1:Math.min(w/720,available/440);
    const ox=terrain?0:(w-scale*720)/2,oy=terrain?0:(available-scale*440)/2;
    Object.assign(view,{w,h,scale,ox,oy});
    c.setTransform(scale*dpr,0,0,scale*dpr,ox*dpr,oy*dpr);
    c.minLabel=terrain?0:11/scale;
    c.save();sim.draw(c,index,t,view);c.restore();
    if(selected!==null&&sim.probe) {
      const [x,y]=sim.probe.pos(selected);
      dot(c,x,y,7/scale,"#163c87","white",2.2/scale);
      dot(c,x,y,2.3/scale,"white");
    }
  }
  function updateStep() {
    const [head,desc]=selected!==null&&sim.probe?sim.probe.describe(selected,index):sim.explain(index);
    const last=sim.count-1;
    timeline.max=last;timeline.value=index;timeline.style.setProperty("--fill",100*index/Math.max(1,last)+"%");
    timeline.setAttribute("aria-valuetext","第 "+(index+1)+" 步，"+head);
    $("step-n").innerHTML='<b>'+(index+1)+'</b> / '+sim.count;
    $("caption").innerHTML='<strong>'+html(head)+'</strong><span>'+html(desc)+'</span>'+(selected===null?"":button("unselect","close","返回步骤说明"));
    canvas.setAttribute("aria-label",s.name+"，"+head+"。"+desc);
    $action("prev").disabled=index===0;$action("next").disabled=index===last;
    draw();profile();
  }
  function playbackIcon(){
    const btn=$action("play");
    btn.title=playing?"暂停演示":"播放演示";
    btn.setAttribute("aria-label",btn.title);
    btn.innerHTML=icon(playing?"pause":"play",20);
  }
  function pause() {
    if(!playing)return;
    if(clip){clip.stop();clip=null;main.querySelector(".sound").innerHTML=icon("sound",18)+"试听合成音";}
    playing=false;cancelAnimationFrame(request);playbackIcon();draw();
  }
  function go(i) {
    pause();preview=false;index=clamp(i,0,sim.count-1);updateStep();
  }
  function frame(now) {
    if(!playing)return;
    if(clip) {
      const step=Math.floor(clip.position()*(sim.count-1));
      if(index!==step){index=step;updateStep();}
      if(index===sim.count-1){pause();return;}
      request=requestAnimationFrame(frame);return;
    }
    const dur=(sim.duration||1750)/Number($("speed").value);
    const elapsed=(now-started)/dur;
    if(elapsed>=1) {
      started=now;index++;updateStep();
      if(index>=sim.count-1){pause();return;}
    } else if(!reduced&&sim.interpolate) {
      const f=clamp((elapsed-.35)/.65,0,1);
      if(f>0)draw(f*f*(3-2*f));
    }
    request=requestAnimationFrame(frame);
  }
  function play() {
    if(playing){pause();return;}
    selected=null;
    go(preview||index===sim.count-1?0:index);
    started=performance.now();playing=true;playbackIcon();request=requestAnimationFrame(frame);
  }
  function apply(reset=false) {
    pause();
    const atEnd=sim&&index===sim.count-1;
    for(const f of s.fields) {
      const input=$("field-"+f.key);
      if(reset)input.value=f.value;
      const val=f.type==="seed"?clamp(Math.round(Number(input.value)||0),0,999999):Number(input.value);
      params[f.key]=val;
      if(f.type==="range"){
        const formatted=val.toFixed(f.step<1?1:0)+f.unit;
        $("value-"+f.key).textContent=formatted;input.setAttribute("aria-valuetext",formatted);
        input.style.setProperty("--fill",100*(val-f.min)/(f.max-f.min)+"%");
      }
    }
    const prevWidth=sim?.probe?.w;
    sim=s.build({...params});
    if(reset||prevWidth!==sim.probe?.w)selected=null;
    if(reset)preview=true;
    index=reset?(sim.preview??sim.count-1):atEnd?sim.count-1:Math.min(index,sim.count-1);
    if(reset) {Object.assign(view,initView);$("speed").value="1";setView(0);}
    updateStep();
  }
  function setView(mode) {
    view.mode=mode;
    stage.querySelectorAll("[data-view]").forEach(el=>el.setAttribute("aria-pressed",+el.dataset.view===mode));
    if(terrain)$("cue").lastElementChild.textContent=mode?"浅色代表高地 · 点选查看数值":detail;
  }
  function profile() {
    const slice=$("profile");if(!slice)return;
    const row=selected===null?23:Math.floor(selected/48);
    const data=sim.field.slice(row*48,row*48+48);
    const r=random(params.seed+row),h=23;
    const series=[data.map(()=>Math.round(r()*h)),data.map(d=>d.h)];
    const charts=series.map((heights,j)=>{
      const bars=heights.map((v,k)=>'<i style="height:'+v/h*100+'%;background:'+
        (selected===k+row*48?"#f18d33":v<=params.sea?"#89c9f5":j?"#54ae89":"#9cabc3")+'"></i>').join("");
      return '<div><b>'+(j?"值噪声生成的岛屿":"逐格独立抽取高度")+'</b><div class="bars">'+bars+'<span style="bottom:'+params.sea/h*100+'%"></span></div></div>';
    });
    slice.innerHTML='<figcaption>横切第 '+(row+1)+' 行，看地面怎样起伏</figcaption><div class="profiles">'+charts.join("")+'</div>'+
      '<p>每根柱子代表一格地面，蓝线是当前海平面（'+params.sea+' 格）。'+(selected===null?"点选上方地图中的格子，查看它所在的一行。":"当前选中第 "+(selected%48+1)+" 列，岛上这格高 "+sim.field[selected].h+" 格。")+'</p>';
  }
  function tab(id) {
    activeTab=id;
    document.querySelectorAll("[data-tab]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.tab===id));
    const d=$("detail");
    if(id===0)d.innerHTML=theoryCards(s);
    if(id===0&&s.id==="noise"){
      d.firstElementChild.insertAdjacentHTML("beforeend",'<figure id="profile"></figure>');
      profile();
    }
    if(id===1)d.innerHTML='<pre><code>'+s.code.map((l,i)=>'<span><em>'+(i+1)+'</em>'+html(l)+'</span>').join("")+'</code></pre>';
    if(id===2) {
      const [q,answers,correct,explanation]=s.quiz;
      d.innerHTML='<h3>'+q+'</h3><div class="answers">'+answers.map((a,i)=>'<button data-answer="'+i+'" class="'+(choiceIndex===i?i===correct?"correct":"wrong":"")+'">'+String.fromCharCode(65+i)+'　'+html(a)+'</button>').join("")+'</div><p role="status">'+
        (choiceIndex<0?"":'<b>'+(choiceIndex===correct?"答对了。":"再想一想。")+'</b>'+html(explanation))+'</p>';
    }
  }
  function zoomBy(delta){view.zoom=clamp(view.zoom+delta,.65,2.6);draw();}
  const handlers={play,prev:()=>go(index-1),next:()=>go(index+1),in:()=>zoomBy(.15),out:()=>zoomBy(-.15),
    unselect(){selected=null;updateStep();},
    focus(){Object.assign(view,{...initView,mode:view.mode});draw();},
    reset:()=>apply(true),
    dice(){const input=$("field-seed");input.value=(params.seed+1+Math.floor(Math.random()*999999))%1000000;apply();},
    sound(){
      if(clip){pause();return;}
      go(0);
      try {
        clip=s.sound(params);
        main.querySelector(".sound").innerHTML=icon("pause",18)+"停止试听";
        playing=true;playbackIcon();request=requestAnimationFrame(frame);
      }catch{
        showDialog("试听不可用","<p>当前浏览器无法播放合成音。可继续调整频率和衰减时间，观察波形。</p>");
      }
    },
    full(){
      const big=viewer.classList.toggle("big");
      document.body.classList.toggle("expanded",big);
      $action("full").innerHTML=icon(big?"small":"full");
      $action("full").title=big?"退出放大":"放大演示";
      $action("full").setAttribute("aria-label",$action("full").title);
      document.querySelector(".topbar").inert=big;document.querySelector("aside").inert=big;
      for(const el of main.children)if(!el.contains(viewer))el.inert=big;
      main.querySelector(".settings").inert=big;
      draw();
    }};
  main.onclick=e=>{
    const b=e.target.closest("button");if(!b)return;
    const {action,view:mode,tab:id,answer,tip}=b.dataset;
    if(b.hasAttribute("data-flip-card"))flipCard(b);
    if(action&&handlers[action])handlers[action]();
    if(mode!==undefined){setView(+mode);draw();}
    if(id!==undefined)tab(+id);
    if(answer!==undefined){choiceIndex=+answer;tab(2);$("detail").querySelectorAll("button")[choiceIndex].focus({preventScroll:true});}
    if(tip)showTip(b,true);
  };
  function hideTip(){hoverTip?.remove();hoverTip=null;}
  function showTip(b,pin=false){
    if(hoverTip?.parentElement===b.parentElement&&pin&&hoverTip.dataset.pinned){hideTip();return;}
    hideTip();
    hoverTip=document.createElement("div");hoverTip.className="tooltip";hoverTip.role="tooltip";
    hoverTip.textContent=s.fields.find(f=>f.key===b.dataset.tip).tip;
    if(pin)hoverTip.dataset.pinned="true";
    b.parentElement.append(hoverTip);
  }
  main.querySelectorAll("[data-tip]").forEach(b=>{
    b.onmouseenter=()=>showTip(b);b.onmouseleave=()=>{if(!hoverTip?.dataset.pinned)hideTip();};b.onblur=hideTip;
  });
  for(const f of s.fields) {
    const input=$("field-"+f.key);
    input.oninput=()=>{if(input.value!=="")apply();};
    if(f.type==="seed")input.onchange=()=>{input.value=clamp(Math.round(Number(input.value)||0),0,999999);apply();};
  }
  timeline.oninput=()=>go(Number(timeline.value));
  $("speed").onchange=()=>{if(clip)pause();started=performance.now();};
  let drag;
  if(terrain||s.cue) {
    canvas.tabIndex=0;
    canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,view.angle,view.tilt];canvas.setPointerCapture(e.pointerId);};
    canvas.onpointerup=e=>{
      if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5&&sim.probe){
        pause();
        const box=canvas.getBoundingClientRect();
        const hit=sim.probe.pick((e.clientX-box.left-view.ox)/view.scale,(e.clientY-box.top-view.oy)/view.scale);
        selected=selected===hit?null:hit;updateStep();
      }
      drag=null;
    };
    canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null;};
    canvas.onkeydown=e=>{
      const probe=sim.probe;
      if(!probe)return;
      const {w,h}=probe;
      if(e.key==="Escape"){handlers.unselect();return;}
      if(e.key!=="Enter"&&!(selected!==null&&e.key.startsWith("Arrow")))return;
      e.preventDefault();e.stopPropagation();pause();
      if(e.key==="Enter")selected=selected===null?Math.floor(h/2)*w+Math.floor(w/2):null;
      else {
        const dx=+(e.key==="ArrowRight")-(e.key==="ArrowLeft"),dy=+(e.key==="ArrowDown")-(e.key==="ArrowUp");
        selected=clamp(selected%w+dx,0,w-1)+clamp(Math.floor(selected/w)+dy,0,h-1)*w;
      }
      updateStep();
    };
  }
  if(terrain) {
    canvas.onpointermove=e=>{
      if(!drag||view.mode)return;
      view.angle=drag[2]+(e.clientX-drag[0])*.009;view.tilt=clamp(drag[3]+(e.clientY-drag[1])*.004,.21,.85);draw();
    };
    canvas.onwheel=e=>{if(!e.ctrlKey){e.preventDefault();zoomBy(-Math.sign(e.deltaY)*.08);}};
  }
  const session=sessions.get(s.id);
  if(session) {
    for(const f of s.fields)$("field-"+f.key).value=session.params[f.key];
    index=session.index;preview=session.preview;choiceIndex=session.choiceIndex;
    Object.assign(view,session.view);setView(view.mode);
    $("speed").value=session.speed;
    apply();selected=session.selected;updateStep();tab(session.activeTab);
  }else{apply(true);tab(0);}
  const observer=new ResizeObserver(()=>draw());observer.observe(stage);
  current={pause,play,go:delta=>go(index+delta),escape:()=>{hideTip();if(viewer.classList.contains("big"))handlers.full();}};
  return ()=>{
    pause();observer.disconnect();current.escape();
    sessions.set(s.id,{index,params,view,preview,choiceIndex,activeTab,selected,speed:$("speed").value});
    main.onclick=null;current=null;
  };
}
function inline(text) {
  return html(text).replace(/\[([^\]]+)\]\(([^)]+)\)/g,(m,label,url)=>{
    if(/^#(?:lab|notes|terms|essay|report)(?:\/[\w-]+)*$/.test(url))return '<a href="'+url+'">'+label+'</a>';
    const n=parseInt(url,10);
    if(n>=1&&n<=9&&url.endsWith(".md"))return '<a href="#notes/'+n+'">'+label+'</a>';
    return /^https:\/\//.test(url)?'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+label+'</a>':label;
  }).replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>").replace(/\*([^*]+)\*/g,"<em>$1</em>").replace(/`([^`]+)`/g,"<code>$1</code>");
}
function markdown(lines) {
  let out="";
  for(let k=0;k<lines.length;k++) {
    const row=lines[k].trim();if(!row)continue;
    if(row.startsWith("|")) {
      out+='<div class="table"><table>';
      const start=k;
      while(lines[k]?.startsWith("|")) {
        const cells=lines[k].slice(1,-1).split("|"),el=k===start?"th":"td";k++;
        if(cells.every(x=>/^\s*:?-+:?\s*$/.test(x)))continue;
        out+="<tr>"+cells.map(x=>"<"+el+">"+inline(x.trim())+"</"+el+">").join("")+"</tr>";
      }
      k--;out+="</table></div>";
    } else if(/^#{2,3} /.test(row)){
      const el=row.startsWith("###")?"h3":"h2";out+="<"+el+">"+inline(row.replace(/^#+ /,""))+"</"+el+">";
    } else out+="<p>"+inline(row.replace(/^- /,"• "))+"</p>";
  }
  return out;
}
function render() {
  modal.close();document.body.classList.remove("menu-open");
  const [target,id,sub,part]=location.hash.slice(1).split("/");
  if(page==="report"&&target==="report"&&foldReport.same(id)){
    search.value="";foldReport.jump(id);sidebar();return;
  }
  release();release=()=>{};
  page=["lab","terms","notes","report"].includes(target)?target:"essay";
  document.body.classList.toggle("essay-mode",page==="essay"||page==="report");
  if(page==="essay")release=readEssay(+id||1,+sub||0);
  else if(page==="report")release=foldReport.read(id);
  else if(page==="lab"){
    active=experiments.find(s=>s.id===id)||experiments[0];chapter=active.chapter;
    if(!expanded.has(chapter))expanded=new Set([chapter]);
    release=experiment(active);
  } else if(page==="notes") {chapter=notes[+id-1]?+id:1;release=readGuide(chapter,sub==="read"?+part:undefined,search.value.trim().toLowerCase());}
  else release=glossary(id);
  document.title=(page==="essay"?"程序化生成技术综述":page==="report"?foldReport.title():page==="lab"?active.name:page==="terms"?"术语图卡":chapters[chapter-1][0])+" · 生成算法实验室";
  document.querySelectorAll("[data-route]").forEach(a=>{
    if(a.dataset.route===page)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
    if(a.dataset.route==="essay"){
      a.href=page==="essay"?"#essay/1":essayReturn;
      a.textContent=page!=="essay"&&essayReturn!=="#essay/1"?"返回综述":"研究综述";
    }
    if(a.dataset.route==="lab")a.href="#lab/"+active.id;
    if(a.dataset.route==="notes")a.href="#notes/"+chapter;
  });
  search.value="";sidebar();progress();
  if(page!=="essay"&&page!=="report"&&sub!=="read")window.scrollTo(0,0);
  $("chapters").querySelector('[aria-current="page"], a.selected')?.scrollIntoView({block:"nearest"});
}
document.addEventListener("click",e=>{
  const el=e.target.closest("button,a");
  if(e.target===modal)modal.close();
  if(!el)return;
  if(el.tagName==="A"){
    document.body.classList.remove("menu-open");modal.close();
    if(el.hash&&el.hash===location.hash&&el.closest("aside,header,.essay footer,.fold-report")){e.preventDefault();render();}
    return;
  }
  const id=Number(el.dataset.chapter);
  if(id){if(search.value){search.value="";expanded=new Set([id]);}else if(expanded.has(id))expanded.delete(id);else expanded.add(id);sidebar();}
  switch(el.dataset.action){
    case "menu":document.body.classList.toggle("menu-open");break;
    case "expand":expanded=new Set(expanded.size===chapters.length?[]:chapters.map((_,i)=>i+1));sidebar();break;
    case "mark":
      if(visited.has(active.id))visited.delete(active.id);else visited.add(active.id);
      try{localStorage.setItem("pcg-lab-learned-v1",JSON.stringify([...visited]));}catch{storage=false;}
      progress();sidebar();break;
    case "progress":
      showDialog("实验进度",'<p>已学会 '+visited.size+' / '+experiments.length+' 个实验。'+(storage?"进度保存在当前浏览器。":"当前浏览器仅在本次打开时保留进度。")+'</p><div class="progress-list">'+experiments.map(link).join("")+'</div>');break;
    case "help":
      showDialog("使用指南",'<p>程序化内容生成（PCG）用一组规则或样本生成地图、人物和事件。这里的实验都用简化的小例子展示其中一个决定。</p>'+
        [["book","研究综述","跟着一把钥匙读完九节。点文中的链接进入实验，点顶部的返回综述能回到刚读的段落。"],["notebook","专题笔记","图解下方接着调研原文。可以直接对照整张表，也可以逐条看。"],["play","互动实验","初始画面先展示效果。点击播放，拖动进度条或用左右方向键拆开每一步。空格可以暂停和继续。"],["sliders","每次只改一个条件","拖滑杆或切换选项。点参数旁的问号了解含义，用重置恢复初始示例。"],["layers","实验报告","在《折界》和《错页馆》之间切换，拖动白线对比实景，用剖面查看视锥、门洞与楼梯。报告末尾有复现实验的步骤。"],["book","术语图卡","切换图卡的前后画面，下方附有释义和对应实验。看图猜词可以练习区分相近概念。"]].map(([img,t,p])=>'<div class="how">'+icon(img,21)+'<div><h3>'+t+'</h3><p>'+p+'</p></div></div>').join(""));break;
    case "close":modal.close();break;
  }
});
search.oninput=()=>{
  sidebar();
  if(page==="terms")filterCards(search.value);
};
document.addEventListener("keydown",e=>{
  if(modal.open)return;
  if(e.key==="Escape"){document.body.classList.remove("menu-open");current?.escape();}
  if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches("input,textarea,select")||(e.target.matches("button")&&!e.key.startsWith("Arrow")))return;
  if(e.key==="/"&&!document.body.classList.contains("expanded")){
    e.preventDefault();if(matchMedia("(max-width: 940px)").matches)document.body.classList.add("menu-open");search.focus();
  }
  if(current&&[" ","ArrowRight","ArrowLeft"].includes(e.key)){
    e.preventDefault();if(e.key===" ")current.play();else current.go(e.key==="ArrowRight"?1:-1);
  }
});
document.addEventListener("visibilitychange",()=>{if(document.hidden)current?.pause();});
if("scrollRestoration" in history)history.scrollRestoration="manual";
window.addEventListener("hashchange",render);
render();
