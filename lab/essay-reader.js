"use strict";
// A single, continuous article. The section and paragraph numbers in the hash
// are stable across the round trip to an experiment, including on file://.
const essayBlocks=essay.map(section=>section.body.trim().split(/\n\n+/));
let essaySection=1,essayReturn="#essay/1";
function essayDirectory(query){
  const results=[];
  for(const [i,section] of essay.entries()){
    const n=i+1,selected=essaySection===n;
    const match=[section.title,section.toc].some(t=>t.toLowerCase().includes(query));
    const entry=(target,context="")=>`<a data-essay-chapter="${n}" href="${target}" ${selected&&!query?'aria-current="location"':""}>
      <span>${String(n).padStart(2,"0")}</span><span>${html(section.toc)}${context?`<small>${html(context)}</small>`:""}</span></a>`;
    if(match)results.push(entry("#essay/"+n));
    if(!query)continue;
    for(const [j,block] of essayBlocks[i].entries()){
      if(block.startsWith("@"))continue;
      const body=block.replace(/\[([^\]]+)\]\([^)]+\)/g,"$1").replace(/\*\*|^### /g,"");
      const index=body.toLowerCase().indexOf(query);
      if(index<0)continue;
      const first=Math.max(0,index-10),end=index+query.length+18;
      const sample=(first?"…":"")+body.slice(first,end)+(end<body.length?"…":"");
      results.push(entry(`#essay/${n}/${j+1}`,sample));
    }
  }
  return `<div class="essay-links">${results.join("")||'<p class="empty">综述中没有这个词。也可以在专题笔记里搜索原文。</p>'}</div>`;
}
function essayBlock(text){
  if(text.startsWith("@"))return essayFigures.markup(text.slice(1));
  if(text.startsWith("### "))return "<h3>"+inline(text.slice(4))+"</h3>";
  return "<p>"+inline(text)+"</p>";
}
function readEssay(n,block){
  essaySection=essay[n-1]?n:1;
  main.innerHTML=`<article class="essay" aria-label="程序化生成技术综述">
    ${essay.map(({title},i)=>{
      const level=i===0?"h1":"h2";
      return `<section id="essay-${i+1}" class="essay-section">
        <${level} tabindex="-1">${i?`<span>${["一","二","三","四","五","六","七","八","九"][i]}、</span>`:""}${html(title)}</${level}>
        ${essayBlocks[i].map(essayBlock).join("\n")}
      </section>`;
    }).join("")}
    <footer>文中的公寓、尺寸和分数是教学示例。点击文中的实验名称可在本地操作，论文和作者资料需联网。<a href="#essay/1">回到开头 ↑</a></footer>
  </article>`;
  const article=main.querySelector(".essay");
  const sections=[...article.querySelectorAll(".essay-section")];
  const start=sections[essaySection-1];
  const destination=start.children[block]||start.children[0];
  const topbar=document.querySelector(".topbar");
  let raf=0;
  function track(){
    raf=0;
    const top=topbar.offsetHeight+42;
    let active=1;
    sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<=top)active=i+1;});
    if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-1)active=sections.length;
    essaySection=active;
    if(search.value.trim())return;
    const link=$("chapters").querySelector(`[data-essay-chapter="${active}"]`);
    if(!link||link.hasAttribute("aria-current"))return;
    $("chapters").querySelector("[aria-current]")?.removeAttribute("aria-current");
    link.setAttribute("aria-current","location");
    const side=link.closest("aside"),y=link.offsetTop-side.scrollTop;
    if(y<0||y+link.offsetHeight>side.clientHeight)side.scrollTop=link.offsetTop-side.clientHeight/2;
  }
  function onScroll(){if(!raf)raf=requestAnimationFrame(track);}
  function remember(el){
    const section=el.closest(".essay-section");
    if(!section)return;
    const i=sections.indexOf(section),j=[...section.children].indexOf(el);
    essayReturn=`#essay/${i+1}/${j}`;
    // Browsers that disallow history replacement on local files still have the
    // direct return link in the main navigation.
    try{history.replaceState(null,"",essayReturn);}catch{}
  }
  function follow(e){
    const link=e.target.closest('a[href^="#"]');
    if(!link||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    if(link.closest(".essay-section"))remember(link.closest("p"));
    else if(link.closest(".topbar")&&link.dataset.route!=="essay"&&link.dataset.route){
      const section=sections[essaySection-1],top=topbar.offsetHeight+24;
      remember([...section.children].find(el=>el.getBoundingClientRect().bottom>top)||section.lastElementChild);
    }
  }
  function position(){
    if(essaySection===1&&!block)window.scrollTo(0,0);
    else destination.scrollIntoView({block:"start"});
    if(block)destination.classList.add("reading-position");
    track();
  }
  window.addEventListener("scroll",onScroll,{passive:true});
  article.addEventListener("input",essayFigures.update);
  document.addEventListener("click",follow,true);
  position();
  return ()=>{
    cancelAnimationFrame(raf);
    window.removeEventListener("scroll",onScroll);
    article.removeEventListener("input",essayFigures.update);
    document.removeEventListener("click",follow,true);
  };
}
