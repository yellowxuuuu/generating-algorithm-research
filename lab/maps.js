"use strict";
(() => {
  define({
    id:"bsp",chapter:1,name:"二叉空间分割",en:"BSP",aliases:"房间 地牢 走廊 切割",
    question:"一块空地怎样切出大小各异的房间，还能保证每间都有路可走？",
    fields:[seedField(97),range("levels","切分层数",1,4,3,"每层让现有地块各切一次，房间数会翻倍。"," 层"),
      range("gap","房间留边",1,4,2,"每个房间从地块四周向内缩，空出的地方用来放走廊。"," 格")],
    hint:"把切分层数从 2 调到 3。看看新增的走廊怎样把两组房间连起来。",
    theory:[["为什么房间不会重叠？","从整层楼开始，每次把长方形沿一个方向切成两半。每次切分都产生两个子区域，所以叫二叉空间分割。房间只在最后得到的小块内生成。"],
      ["怎样保证连通？","先连接同一个小区域里的两个房间，再连接两组已经相通的房间。一路合并回最外层，就能从任意房间走到其他房间。实际铺设的走廊可能交叉，产生额外近路。"]],
    code:["从整块区域开始","重复指定层数","    沿每块区域较长的方向，在中间附近随机切开","在每块内缩后的区域里放一间房","从最后一次切分往回走","    用折线连接两个子区域各自的一间房"],
    quiz:["切了 3 层，每一层都把所有地块一分为二，最后有几间房？",["6 间","8 间","9 间"],1,"房间数依次为 1、2、4、8。每间都只占自己所在的地块。"],
    build(p) {
      const r=random(p.seed),root={x:0,y:0,w:96,h:54},levels=[[root]];
      for(let i=1;i<=p.levels;i++) {
        levels.push(levels.at(-1).flatMap(b=>{
          const horizontal=b.w<b.h,k=horizontal?"h":"w",pos=horizontal?"y":"x";
          const cut=Math.round(b[k]*(.41+r()*.18));
          return b.children=[{...b,[k]:cut},{...b,[pos]:b[pos]+cut,[k]:b[k]-cut}];
        }));
      }
      const rooms=levels.at(-1);
      rooms.forEach(b=>{b.center=[b.x+b.w/2,b.y+b.h/2];});
      let roads=[];
      const frames=levels.map((boxes,i)=>({boxes,note:i?["切分第 "+i+" 层","沿较长的一边随机切开，每块分成两块。现在有 "+boxes.length+" 块独立区域。"]:["划出边界","这块 96 × 54 格的空地是整棵分割树的起点。"]}));
      frames.push({boxes:rooms,roads:[],note:["放入房间","每块地向内留出 "+p.gap+" 格，浅蓝色是可以走动的房间。"]});
      for(let k=p.levels-1;k>=0;k--) {
        const latest=levels[k].map(b=>{
          const [a,d]=b.children.map(x=>x.center);
          b.center=pick([a,d],r);
          return [a,[d[0],a[1]],d];
        });
        roads=roads.concat(latest);
        frames.push({boxes:rooms,roads,latest,note:[k?"连接子区域":"整层连通","本轮用橙色走廊接通 "+latest.length+" 对子区域。"+(k?"下轮会把更大的区域连起来。":"所有 "+rooms.length+" 间房都能互相到达。")]});
      }
      return withFrames(frames,(c,f)=>{
        c.translate(48,44);c.scale(6.5,6.5);
        for(const b of f.boxes) {
          rect(c,b.x,b.y,b.w,b.h,"#e0eafe");
          line(c,[[b.x,b.y],[b.x+b.w,b.y],[b.x+b.w,b.y+b.h],[b.x,b.y+b.h],[b.x,b.y]],"#849fd4",.25);
          if(f.roads) {
            const gap=Math.min(p.gap,b.w/2-.5,b.h/2-.5);
            rect(c,b.x+gap,b.y+gap,b.w-2*gap,b.h-2*gap,"#accdff",.55);
          }
        }
        for(const road of f.roads||[])line(c,road,f.latest.includes(road)?"#f19e49":blue,1.45);
        if(f.roads)for(const b of rooms)dot(c,...b.center,.68,"white",blue,.36);
      });
    }
  });

  function walls(a,i,w,h) {
    let count=0;const x=i%w,y=Math.floor(i/w);
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
      if(dx||dy)count+=x+dx<0||x+dx>=w||y+dy<0||y+dy>=h?1:a[i+dy*w+dx];
    }
    return count;
  }
  function caveStep(a,w,h,limit) {
    return a.map((_,i)=>+(walls(a,i,w,h)>=limit));
  }
  function components(a,w,h) {
    const groups=a.map(()=>-1),sizes=[];
    for(let i=0;i<a.length;i++){
      if(a[i]||groups[i]>=0)continue;
      const q=[i];groups[i]=sizes.length;
      for(let j=0;j<q.length;j++)for(const k of gridNeighbors(q[j],w,h)){
        if(!a[k]&&groups[k]<0){groups[k]=sizes.length;q.push(k);}
      }
      sizes.push(q.length);
    }
    return {groups,sizes};
  }
  define({
    id:"cave",chapter:1,name:"元胞自动机",en:"Cellular Automata",aliases:"洞穴 邻居 CA",
    question:"满屏随机的黑白方格，怎样靠一条邻居规则变成弯曲的洞穴？",
    cue:"点一格，数一数周围的岩壁",
    fields:[seedField(5),range("rate","初始岩壁比例",30,70,56,"每格在第一轮成为岩壁的概率。","%"),
      range("limit","岩壁邻居门槛",3,6,5,"八个邻居里有这么多格是墙，下一轮中心就变成墙。"," 格"),
      range("rounds","更新轮数",1,10,5,"每轮同时更新所有格子。"," 轮")],
    hint:"把邻居门槛从 5 降到 4。同一张起始图会留下更多岩壁，还是更多空地？",
    theory:[["格子也能同时作决定","每格只看周围八格。邻居中的岩壁达到门槛，它下一轮就成为岩壁。边界外按岩壁处理。每轮先读旧图，算完所有格子再换成新图。"],
      ["洞穴成形后，能从头走到尾吗？","从一块空地出发，向上下左右扩散，能走到的空地算同一片。末帧用亮蓝标记最大片空地，橙色标记其他片区。要把它们连起来还需另挖通道。"]],
    code:["按概率填入岩壁和空地","重复指定轮数","    从旧图数每格周围 8 个邻居中的岩壁数","    新图[格子] = 岩壁数达到门槛 ? 岩壁 : 空地","    旧图 = 新图","从各片空地出发，计算四方向连通区域"],
    quiz:["某格周围有 4 块岩壁，门槛为 5。下一轮它是什么？",["岩壁","空地","由随机种子再抽一次"],1,"4 小于 5，写入空地。只有初始地图用到随机抽样。"],
    build(p) {
      const w=42,h=24,r=random(p.seed),frames=[];
      let cells=seq(w*h,()=>+(r()<p.rate/100));
      for(let k=0;k<=p.rounds;k++){
        frames.push({cells,note:[k?"第 "+k+" 轮":"撒入岩壁","深蓝色是岩壁，浅色是空地。这一帧有 "+sum(cells)+" 格岩壁。"+(k?"每格只读取上一轮的邻居。":"播放后，零散的小点会逐渐聚合。")]});
        if(k<p.rounds)cells=caveStep(cells,w,h,p.limit);
      }
      const {groups,sizes}=components(cells,w,h),big=sizes.indexOf(Math.max(...sizes));
      frames.push({cells,groups,note:["检查连通性",sizes.length?"空地分成 "+sizes.length+" 片。最大一片有 "+sizes[big]+" 格，标为亮蓝色。"+(sizes.length>1?"橙色区域暂时与它隔开。":"所有空地相通。"):"全是岩壁。提高门槛或减少初始岩壁，再试一次。"]});
      return withFrames(frames,(c,f)=>{
        rect(c,43,38,634,364,"#ceddf5",6);
        f.cells.forEach((v,i)=>rect(c,45+i%w*15,40+Math.floor(i/w)*15,14.7,14.7,
          v?"#354c70":!f.groups?"#f8fcff":groups[i]===big?"#8ac8ff":"#ffce89",1));
      },{duration:1100,probe:gridProbe(w,h,45,40,15,(k,i)=>{
        const a=frames[i].cells,n=walls(a,k,w,h);
        return [a[k]?"岩壁":"空地","周围八格中有 "+n+" 格岩壁，门槛为 "+p.limit+"。"+(i<p.rounds?"下一轮":"再迭代一轮，这里")+(n>=p.limit?"会是岩壁。":"会是空地。")];
      })});
    }
  });

  define({
    id:"wfc",chapter:1,name:"波函数坍缩",en:"Wave Function Collapse",aliases:"WFC 传播 约束 图块 邻接",
    question:"怎样只靠相邻两格的拼接规则，让海水和草地之间总有一层沙滩？",
    cue:"点选格子，查看候选变化",
    fields:[seedField(431),range("width","横向格数",6,12,9,"高度按宽度的三分之二取整。格子越多，通常需要决定的次数越多。"," 格"),
      choice("edge","固定边界",["左海右山","中央是水","自由生成"],0,"先固定某几格，再把限制传给邻居。")],
    hint:"点上一步再前进，看看橙框周围的小色块怎样减少。每一个小色块都代表一种候选。",
    theory:[["一格可以有多少种选择？","从海水、沙滩、草地、森林到岩石排成一列。上下左右只能同类相接，或相差一级。每格起初保留全部可能性，确定为海水后，相邻格只能选海水或沙滩。"],
      ["为什么先选最难填的格子？","这里五类等权，候选越少，不确定性越低，也就是熵越低。每次挑候选最少且尚未确定的格子，再随机选一个。反复删掉邻格中失去支持的候选，这叫约束传播。"],
      ["局部与全局","本例允许相同地块挨在一起。更复杂的规则可能把某格的所有候选都删光，需要回溯或重试。图块接缝合法之后，关卡通路还需要单独验证。"]],
    code:["给每格放入五种候选，设置已知边界","传播边界条件","只要还有格子保留多种候选","    从候选最少的未定格中随机选一格","    等概率保留一种候选","    反复删除与相邻格所有候选都冲突的选项","    任一格为空就报告失败"],
    quiz:["某格已确定为海水，和它共边的格子还能选什么？",["只能是沙滩","海水或沙滩","草地或岩石"],1,"相邻允许相同或者相差一级。草地和海水差了两级，必须隔开。"],
    build(p) {
      const w=p.width,h=Math.round(w*2/3),r=random(p.seed),colors=["#429de0","#f2d597","#8bc873","#2e8967","#8b94a2"];
      const names=["海水","沙滩","草地","森林","岩石"],frames=[],cells=seq(w*h,()=>seq(5));
      const save=(k,note)=>frames.push({cells:cells.slice(),k,note});
      if(!p.edge)for(let i=0;i<h;i++){cells[i*w]=[0];cells[i*w+w-1]=[4];}
      if(p.edge===1)cells[Math.floor(h/2)*w+Math.floor(w/2)]=[0];
      save(-1,["列出候选","一个大色块代表已决定的地形。小色块列出该格可选的地形，顺序与下方图例一致。"]);
      function propagate(q) {
        let removed=0;
        for(let i=0;i<q.length;i++)for(const k of gridNeighbors(q[i],w,h)) {
          const next=cells[k].filter(v=>cells[q[i]].some(t=>Math.abs(t-v)<=1));
          if(next.length<cells[k].length){removed+=cells[k].length-next.length;cells[k]=next;q.push(k);}
        }
        return removed;
      }
      const initial=propagate(seq(cells.length));
      if(initial)save(-1,["传播边界","固定格子沿四个方向传递限制，合计排除了 "+initial+" 个候选。"]);
      while(cells.some(a=>a.length>1)) {
        const min=Math.min(...cells.map(a=>a.length>1?a.length:Infinity));
        const k=pick(seq(w*h).filter(i=>cells[i].length===min),r),v=pick(cells[k],r);
        cells[k]=[v];
        const n=propagate([k]);
        save(k,["选择与传播","橙框格有 "+min+" 种选择，这次选中"+names[v]+"。传播后，其他格子又排除了 "+n+" 个候选。"]);
      }
      save(-1,["拼接完成","所有格子只剩一种地形。沿任意一条水平或竖直路线观察，海水和草地之间一定经过沙滩。"]);
      const size=Math.min(570/w,313/h);
      const preview=frames.findIndex(f=>f.k>=0&&f.cells.filter(a=>a.length===1).length>=w*h*.45);
      return withFrames(frames,(c,f)=>{
        f.cells.forEach((a,k)=>{
          const x=360+(k%w-w/2)*size,y=199+(Math.floor(k/w)-h/2)*size;
          rect(c,x+1,y+1,size-2,size-2,a.length===1?colors[a[0]]:"#fff",4);
          if(a.length>1)a.forEach(v=>dot(c,x+size*(.25+(v%3)*.25),y+size*(.38+Math.floor(v/3)*.25),size*.098,colors[v]));
          if(f.k===k){c.lineWidth=3.5;c.strokeStyle="#ff7f2e";c.strokeRect(x+1,y+1,size-2,size-2);}
        });
        names.forEach((n,i)=>{rect(c,118+i*106,374,19,19,colors[i],4);label(c,n,144+i*106,384,slate,18,550,"left");});
      },{duration:650,preview,probe:gridProbe(w,h,360-size*w/2,199-size*h/2,size,(k,i)=>{
        const a=frames[i].cells[k],previous=frames[Math.max(0,i-1)].cells[k];
        const removed=previous.filter(v=>!a.includes(v));
        return [a.length+" 种候选",a.map(v=>names[v]).join("、")+"。"+(removed.length?"这一步排除了"+removed.map(v=>names[v]).join("、")+"。":"用上一步和下一步跟踪这个格子。")];
      })});
    }
  });
})();
