"use strict";
const guideSessions=new Map();
function noteGroups(n){
  const [head,...lines]=notes[n-1].text.split("\n");
  const groups=[{name:head.slice(2),lines:[]}];
  for(const line of lines){
    if(line.startsWith("## "))groups.push({name:line.slice(3),lines:[]});
    else groups.at(-1).lines.push(line);
  }
  return groups;
}
function reading(n){
  const note=notes[n-1];
  return `<article class="notes reading" id="reading">
    <h2>${icon("notebook",20)}调研原文</h2>
    <div id="method-index"></div>
    ${noteGroups(n).map(({name,lines},i)=>`<section id="passage-${i}" class="raw-part"><h3 tabindex="-1">${html(name)}</h3>
      <div class="passage">${markdown(lines)}</div></section>`).join("")}
    <div class="source">原始笔记　<a href="./research/${encodeURIComponent(note.file)}">${html(note.file)}</a>　外部资料需联网阅读</div></article>`;
}
function openReading(index){
  const passage=$("passage-"+index);
  const el=passage||$("reading");
  el.scrollIntoView({block:"start"});
  el.querySelector("h3")?.focus({preventScroll:true});
}
function readGuide(n,openPart,query){
  const g=guide[n-1],s=guideSessions.get(n)||initialGuide(n);
  guideSessions.set(n,s);
  const [question,answers,correct,why]=g.quiz;
  const labs=experiments.filter(e=>e.chapter===n);
  const next=n<guide.length?`<a class="next-guide" href="#notes/${n+1}">下一章 · ${chapters[n][0]}${icon("right",17)}</a>`:
    `<a class="next-guide" href="#terms/quiz">去看图猜词${icon("right",17)}</a>`;
  main.innerHTML=`<div class="title-row guide-heading"><div><h1>${g.title}</h1><p>${g.lead}</p></div>
      <button class="outline-link" data-read>${icon("notebook",17)}调研原文</button></div>
    <div class="guide-layout">
      <section class="illustration" aria-label="${g.concept}图解">
        <div id="picture"></div>
        <div class="figure-bar"><strong id="figure-value" role="status"></strong><div class="figure-tools" id="figure-tools"></div></div>
        <div id="figure-options"></div>
      </section>
      <section class="step-list">
        <h2>${icon("layers",20)}${g.concept}<span>三步图解</span></h2>
        <div class="step-buttons">${g.steps.map(([name,body],i)=>`<button data-step="${i}" aria-label="第 ${i+1} 步，${name}">
          <span class="ordinal">${i+1}</span><span><b>${name}</b><span class="step-explain">${body}</span></span></button>`).join("")}</div>
        <p id="step-focus"></p>
      </section>
    </div>
    <section class="checkpoint"><div><h2>${icon("quiz",19)}想一想</h2><p>${question}</p></div>
      <div class="answers">${answers.map((a,i)=>`<button data-choice="${i}"><b>${i?"B":"A"}</b>${a}</button>`).join("")}</div>
      <p id="reason" role="status"></p>
    </section>
    <div class="guide-nav"><div class="note-links">${labs.map(e=>`<a href="#lab/${e.id}">${icon("flask",16)}${e.name}</a>`).join("")}${n===4?'<a href="#report">《折界》实验报告</a><a href="#report/library">《错页馆》室内实验</a><a href="#report/rooms">《移间》约束生成</a><a href="#report/home">《无址》视线与遮挡</a><a href="#report/wing">《归燕》家具的局部变化</a>':""}</div>${next}</div>
    ${reading(n)}`;
  function answer(){
    main.querySelectorAll("[data-choice]").forEach(b=>{
      const chosen=+b.dataset.choice===s.answer;
      b.className=chosen?(s.answer===correct?"correct":"wrong"):"";
      b.setAttribute("aria-pressed",chosen);
    });
    $("reason").textContent=s.answer<0?"":(s.answer===correct?"答对了。":"再试试。")+why;
    $("reason").hidden=s.answer<0;
  }
  function draw(mask=false){
    const [caption,controls]=guideControls(n,s);
    $("picture").innerHTML=`<svg role="img" aria-label="${g.steps[s.step][0]}，${caption}" viewBox="0 0 600 380" class="guide-svg${mask?" masked":""}">${g.draw(s)}</svg>`;
    $("figure-value").textContent=caption;
    const focused=document.activeElement?.dataset.op;
    $("figure-tools").innerHTML=controls;
    if(focused)$("figure-tools").querySelector(`[data-op="${focused}"]`)?.focus({preventScroll:true});
    $("step-focus").textContent=g.steps[s.step][1];
    main.querySelectorAll("[data-step]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.step===s.step));
    const options=$("figure-options");
    const extra=n===4&&s.step===1?["挂画","台灯","绿植","时钟"]:n===7&&s.step?["旱地直走","旱地绕路","有水直走","有水绕路"]:[];
    options.hidden=!extra.length;
    if(extra.length){
      const op=n===4?"object":"bucket",selected=n===4?s.guess:s.bucket;
      if(!options.firstElementChild)options.innerHTML=extra.map((t,i)=>`<button data-op="${op}" data-v="${i}">${t}</button>`).join("");
      [...options.children].forEach((btn,i)=>btn.setAttribute("aria-pressed",i===selected));
    }
  }
  let timer;
  function stop(){
    clearInterval(timer);s.playing=false;
  }
  function play(){
    if(s.playing){stop();draw();return;}
    if(s.frame===0||s.step!==2)s.frame=5;
    s.step=2;s.playing=true;
    timer=setInterval(()=>{
      s.frame--;
      if(!s.frame)stop();
      draw();
    },720);
    draw();
  }
  function pause(){if(s.playing){stop();draw();}}
  function hidden(){if(document.hidden)pause();}
  document.addEventListener("visibilitychange",hidden);
  main.onclick=e=>{
    const el=e.target.closest("[data-op],[data-step],[data-read],[data-choice],[data-land],[data-object],[data-gap],[data-bucket]");
    if(!el)return;
    const d=el.dataset;
    if("read" in d){pause();openReading();return;}
    if("choice" in d){s.answer=+d.choice;answer();return;}
    if(d.op==="auto"){play();return;}
    stop();
    const before=s.flipped;
    if("step" in d)guideStep(n,s,+d.step);
    else {
      const op=d.op||["land","object","gap","bucket"].find(key=>key in d);
      guideAction(n,s,op,+(d.v??d[op]));
    }
    draw(n===4&&before!==s.flipped&&s.step===1);
  };
  draw();answer();
  const read=mountMethods(n);
  if(openPart!==undefined)read(openPart,query);
  return ()=>{stop();main.onclick=null;document.removeEventListener("visibilitychange",hidden);};
}
