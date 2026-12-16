"use strict";
const termChapter=terms.map(t=>experiments.find(e=>e.id===t[3]).chapter);
const termHits=q=>seq(terms.length).filter(i=>[...terms[i],...captions[i]].join(" ").toLowerCase().includes(q));
function termDirectory(query){
  function row(url,name,img,num=""){
    const activeLink=location.hash===url;
    return `<a class="group term-topic ${activeLink?"selected":""}" href="${url}" ${activeLink?'aria-current="page"':""}>
      ${icon(img,18)}<span>${name}</span><small>${num}</small></a>`;
  }
  if(query)return termHits(query).map(i=>row("#terms/t"+i,terms[i][0],"book")).join("")||'<p class="empty">试试搜“地图”或“种子”。</p>';
  return row("#terms","全部术语","book",terms.length)+chapters.map(([name,img],k)=>row("#terms/"+(k+1),name,img,termChapter.filter(n=>n===k+1).length)).join("")+row("#terms/quiz","看图猜词","quiz");
}
function flipContent(i,after){
  return `${cardPicture(i,after)}<span class="flip-text">${captions[i][+after]}</span>
    <span class="flip-hint"><i class="${after?"":"lit"}"></i><i class="${after?"lit":""}"></i>${after?"回到之前":"看变化"}${icon(after?"reset":"right",14)}</span>`;
}
function pictureButton(i){
  return `<button type="button" class="flip-card" data-flip-card="${i}" aria-pressed="false">${flipContent(i,false)}</button>`;
}
function flipCard(b){
  const state=b.getAttribute("aria-pressed")!=="true";
  b.setAttribute("aria-pressed",state);
  b.innerHTML=flipContent(+b.dataset.flipCard,state);
}
function theoryCards(spec){
  const term=({noise:2,streams:27,bag:26})[spec.id]??terms.findIndex(t=>t[3]===spec.id);
  return `<section class="mini-theory">${term>=0?pictureButton(term):""}
    <div><h3>${spec.theory[0][0]}</h3><p>${spec.theory[0][1]}</p></div></section>
    ${spec.theory.slice(1).map(([t,body])=>`<section class="explain"><h3>${t}</h3><p>${body}</p></section>`).join("")}`;
}
function termCard(i){
  const [term,en,body,id]=terms[i],e=experiments.find(e=>e.id===id);
  return `<section class="term-card"><div class="card-heading"><h3>${term}</h3><span>${en}</span></div>
    ${pictureButton(i)}
    <p>${body}</p>
      <a href="#lab/${id}">${icon("flask",16)}${e.name}</a></section>`;
}
function filterCards(text){
  if(!$("entries"))return;
  $("term-query").value=text;
  const q=text.toLowerCase().trim(),mode=$("entries").dataset.mode;
  const selected=mode[0]==="t"?Number(mode.slice(1)):-1;
  const ids=termHits(q).filter(i=>q||!mode||(selected>=0?selected===i:termChapter[i]===Number(mode)));
  $("entries").innerHTML=ids.map(i=>termCard(i)).join("")||'<p class="empty">暂无匹配的图卡，试试英文缩写或实验名称。</p>';
  $("card-count").textContent=(q?"全部主题中找到 ":"")+ids.length+" 张";
}
function glossary(id=""){
  if(id==="quiz")return pictureQuiz();
  const single=/^t\d+$/.test(id)&&terms[+id.slice(1)];
  const mode=(single||chapters[+id-1])?id:"";
  const subtitle=mode?(single?single[0]:chapters[+id-1][0]):"";
  main.innerHTML=`<div class="title-row guide-heading"><div><h1>术语图卡</h1><p>点图比较前后变化，释义下方可以回到相关实验。</p></div>
      <a class="outline-link" href="#terms/quiz">${icon("quiz",18)}看图猜词</a></div>
    <div class="card-filters"><label class="search">${icon("search",18)}<input type="search" id="term-query" aria-label="查找术语" placeholder="中文、英文或缩写" autocomplete="off"></label>
      <span id="card-count" role="status"></span>${mode?`<a href="#terms">${subtitle} ×</a>`:""}</div>
    <div class="card-grid" id="entries" data-mode="${mode}"></div>`;
  $("term-query").oninput=()=>{search.value=$("term-query").value;sidebar();filterCards(search.value);};
  main.onclick=e=>{const b=e.target.closest("[data-flip-card]");if(b)flipCard(b);};
  filterCards("");
  return ()=>{main.onclick=null;};
}
// Keep the choices in the same subject area when possible, and avoid answer hints in the labels.
function pictureQuiz(){
  const randomize=random(Date.now()>>>0);
  const sets=[[0,1,2,3,4],[5,6,7,8,9,10],[11,12,13],[14,15,16,17,18],[19,23,24],[20,21,22],[25,26,27]];
  let deck,index,choice,options,missed;
  function deal(ids){
    deck=ids||shuffle(seq(terms.length),randomize).slice(0,6);
    missed=[];index=0;ask();
  }
  function ask(){
    const i=deck[index];
    const distractors=shuffle(sets.find(set=>set.includes(i)).filter(k=>k!==i),randomize).slice(0,2);
    options=shuffle([i,...distractors],randomize);choice=-1;
    main.innerHTML=`<div class="title-row guide-heading"><div><h1>看图猜词</h1><p>点图切换前后两个状态，选出对应的概念。</p></div>
      <a class="outline-link" href="#terms">${icon("book",17)}全部图卡</a></div>
      <section class="word-quiz">
        <div class="quiz-count">第 ${index+1} / ${deck.length} 题<span>已答对 ${index-missed.length} 题</span></div>
        <progress max="${deck.length}" value="${index}"></progress>
        ${pictureButton(i)}
        <div class="answers">${options.map((k,j)=>`<button data-pick="${k}"><b>${String.fromCharCode(65+j)}</b>${terms[k][0]}</button>`).join("")}</div>
        <div id="quiz-why" role="status"></div>
      </section>`;
  }
  function finish(){
    main.innerHTML=`<section class="word-quiz finish"><h1>答对 ${deck.length-missed.length} / ${deck.length} 题</h1>
      <p>${missed.length?"再切换一次图，看看哪些细节能帮你认出这些词。":"这组图卡已全部答对。"}</p>
      <div>${missed.length?'<button class="action-btn" data-retry>只练错题</button>':""}
        <button class="outline-link" data-more>再来 6 题</button><a class="outline-link" href="#terms">全部图卡</a></div></section>
      <div class="card-grid">${missed.map(i=>termCard(i)).join("")}</div>`;
  }
  main.onclick=e=>{
    const b=e.target.closest("button");if(!b)return;
    const d=b.dataset,i=deck[index];
    if("flipCard" in d){flipCard(b);return;}
    if("pick" in d&&choice<0){
      choice=+d.pick;
      if(choice!==i)missed.push(i);
      main.querySelectorAll("[data-pick]").forEach(el=>{
        el.setAttribute("aria-disabled","true");el.className=+el.dataset.pick===i?"correct":+el.dataset.pick===choice?"wrong":"";
      });
      main.querySelector("progress").value=index+1;
      main.querySelector(".quiz-count span").textContent="已答对 "+(index+1-missed.length)+" 题";
      $("quiz-why").innerHTML=`<p><b>${choice===i?"答对了。":"这张图展示的是"+terms[i][0]+"。"}</b>${terms[i][2]}</p>
        <button class="action-btn" data-next>${index===deck.length-1?"查看结果":"下一题"}${icon("right",16)}</button>`;
      $("quiz-why").querySelector("button").focus({preventScroll:true});
      $("quiz-why").scrollIntoView({block:"nearest"});
      return;
    }
    if("next" in d){if(++index===deck.length)finish();else ask();}
    else if("retry" in d)deal([...missed]);
    else if("more" in d)deal();
    else return;
    window.scrollTo(0,0);
    main.querySelector("h1").tabIndex=-1;
    main.querySelector("h1").focus({preventScroll:true});
  };
  deal();
  return ()=>{main.onclick=null;};
}
