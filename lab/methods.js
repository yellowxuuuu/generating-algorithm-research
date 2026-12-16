"use strict";
// One question per table, in the same order as the original research notes.
// Rows, column headings and citations come directly from the rendered source.
const comparisonQuestions=[
  ["山川和道路怎样生成？","房间怎样连成关卡？","怎样从户型样本学习？"],
  ["改变一件物品会牵动什么？","树木怎样分布和生长？","游戏里的场景怎样做出来？","房间改完要检查什么？"],
  ["带着问题从哪篇读起？","角色怎样记住上一次相遇？","怎样把经历讲成故事？","语言模型在哪一步参与？"],
  ["游戏怎样引导玩家回头？","换掉哪部分还能认出原处？"],
  ["动作怎样适应地形？","怎样生成游戏规则？"],
  ["怎样让模型按要求生成地图？","世界模型怎样记住离开的地方？","怎样测试模型的记忆？"],
  ["同一家餐厅有哪些生成办法？","读论文时该记录什么？"],
  ["六个开源项目，从哪段代码读起？"],
  ["怎样控制随机事件的重复？"]
];
function mountMethods(n){
  const reading=$("reading"),index=$("method-index");
  const sources=[...reading.querySelectorAll(".table")];
  const decks=sources.map((source,k)=>{
    const [head,...rows]=[...source.querySelectorAll("tr")];
    const labels=[...head.cells].map(cell=>cell.textContent);
    const question=comparisonQuestions[n-1][k]||labels[0];
    const panel=document.createElement("section");
    panel.className="method-deck";
    panel.innerHTML=`<div class="method-head"><h3>${html(question)}</h3><button class="outline-link" aria-pressed="false">逐条阅读</button></div>
      <div class="method-detail">
        <div class="method-bar">
          <button class="icon-only" aria-label="上一条">${icon("prev",17)}</button>
          <select aria-label="${html(question)}">${rows.map((row,j)=>`<option value="${j}">${j+1} / ${rows.length}　${html(row.cells[0].textContent)}</option>`).join("")}</select>
          <button class="icon-only" aria-label="下一条">${icon("next",17)}</button>
        </div>
        <div class="method-fields" aria-live="polite"></div>
      </div>`;
    source.before(panel);panel.append(source);
    for(const row of rows)for(const [j,cell] of [...row.cells].entries())cell.dataset.label=labels[j];
    const [all,prev,next]=panel.querySelectorAll("button");
    const select=panel.querySelector("select"),detail=panel.querySelector(".method-detail");
    detail.hidden=true;
    function rowAt(j){
      const picked=(j+rows.length)%rows.length;
      select.value=picked;
      panel.querySelector(".method-fields").innerHTML=[...rows[picked].cells].map((cell,col)=>
        `<div><b>${html(labels[col])}</b><div>${cell.innerHTML}</div></div>`).join("");
    }
    select.onchange=()=>rowAt(select.selectedIndex);
    prev.onclick=()=>rowAt(select.selectedIndex-1);
    next.onclick=()=>rowAt(select.selectedIndex+1);
    all.onclick=()=>{
      source.hidden=!source.hidden;
      detail.hidden=!source.hidden;
      all.textContent=source.hidden?"整表对照":"逐条阅读";
      all.setAttribute("aria-pressed",source.hidden);
    };
    rowAt(0);
    function visit(j){
      detail.hidden=true;source.hidden=false;
      all.textContent="逐条阅读";all.setAttribute("aria-pressed",false);
      rowAt(j);
      const target=j===0?panel:rows[j];
      target.scrollIntoView({block:"start"});
      if(target!==panel){target.classList.add("reading-position");target.tabIndex=-1;}
      (target===panel?all:target).focus({preventScroll:true});
    }
    const jump=document.createElement("button");
    jump.innerHTML=`<span>${html(question)}</span>`;
    jump.onclick=()=>visit(0);
    index.append(jump);
    return {panel,rows,visit};
  });
  index.hidden=!decks.length;
  return (part,query)=>{
    const area=$("passage-"+part);
    if(query&&area){
      for(const {rows,visit,panel} of decks){
        if(!area.contains(panel))continue;
        const j=rows.findIndex(row=>row.textContent.toLowerCase().includes(query));
        if(j!==-1){visit(j);return;}
      }
    }
    openReading(part);
  };
}
