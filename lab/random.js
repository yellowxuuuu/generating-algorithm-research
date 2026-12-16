"use strict";
(() => {
  define({
    id:"evaluate",chapter:7,name:"生成器的表达范围",en:"Expressive Range",aliases:"比较 评估 多样性 质量 性能 分布 统计 样本",
    question:"生成了一百张不同的地图，玩家真的会走上一百种不同长度的路线吗？",
    fields:[seedField(17),range("walls","墙体概率",10,50,27,"每张地图的起点与终点固定为空地，其余格子按此概率填入墙。","%"),
      range("samples","生成地图数",20,200,100,"从同一随机序列依次生成这些小地图。"," 张",10)],
    hint:"让墙体概率从 10% 升到 40%。同时观察绕行路线和无路可走的地图各占多少。",
    theory:[["把地图变成可以核对的数字","在 15 × 9 格的地图里，玩家从左侧中点走到右侧中点，每步只走上下左右。用广度优先搜索从近到远找终点，记录最短路，或单列为无路。"],
      ["柱子越多就越有趣吗？","这张图只测最短路线长度的分布。把墙面纹理换一千次，统计结果仍会相同。难度、趣味与路线选择需要更多指标或真人试玩。"]],
    code:["重复生成指定数量的地图","    随机填墙，保留两端的起点和终点","    从起点做广度优先搜索","    有路时按最少步数归组，无路时单列","统计每组地图数量"],
    quiz:["一百张地图的最短路都是 14 步，可以确定什么？",["所有地图完全相同","在最短路长度这个指标上只有一种结果","玩家体验都一样"],1,"同样长度可以对应许多墙体布局。范围取决于你选择的指标。"],
    build(p) {
      const r=random(p.seed),w=15,h=9,bins=[0,0,0,0,0],frames=[];
      for(let n=1;n<=p.samples;n++) {
        const cells=seq(w*h,()=>r()<p.walls/100);cells[60]=cells[74]=false;
        const path=route(w,h,60,74,i=>cells[i]);
        const bin=!path.length?4:Math.min(3,(path.length-15)/2);
        bins[bin]++;
        if(n===1||n%(p.samples/10)===0||n%5===0)frames.push({cells,path,n,bins:bins.slice(),note:["已测 "+n+" 张","其中 "+(n-bins[4])+" 张能走通。右边这张"+(path.length?"最短要走 "+(path.length-1)+" 步。":"起点与终点之间没有通路。")]});
      }
      return withFrames(frames,(c,f)=>{
        label(c,"最短路线分布",68,69,navy,19,600,"left");
        const max=Math.max(...f.bins);
        f.bins.forEach((count,i)=>{
          const h=count/max*198,x=52+i*65;
          if(h)rect(c,x,336-h,42,h,i===4?"#e58164":"#5181e9",5);
          label(c,count,x+21,320-h,navy,18,600);label(c,["14 步","16 步","18 步","≥20","无路"][i],x+21,357,slate,15);
        });
        label(c,"当前地图",537,106,navy,18,600);
        const pt=i=>[411+i%15*18,227+(Math.floor(i/15)-4)*18];
        f.cells.forEach((v,i)=>{const [x,y]=pt(i);rect(c,x-8.5,y-8.5,17,17,v?"#486185":"white",2);});
        if(f.path.length)line(c,f.path.map(pt),mint,4);
        dot(c,...pt(60),7,blue);dot(c,...pt(74),7,amber);
        label(c,"蓝色起点　橙色终点",537,347,slate,16);
      },{duration:370,bins});
    }
  });
  define({
    id:"maze",chapter:8,name:"迷宫回溯生成",en:"Depth-first Search",aliases:"DFS 源码 MarkovJunior 随机 生成树",
    question:"只允许“向前挖”和“退回去”两种动作，怎么保证每个格子最终都能走到？",
    fields:[seedField(38),range("width","迷宫宽度",5,14,10,"高度约为宽度的六成。每格都是必须到达的一个位置。"," 格"),
      choice("bias","方向偏好",["四个方向等可能","优先横向","优先纵向"],0,"只在尚未访问的邻格中做选择，偏好会改变走廊的形状。")],
    hint:"让进度条停在第一次回退附近。橙点在后退，已开出的蓝色通道为什么还在？",
    theory:[["走进死路怎么办？","用列表记住从起点到当前位置的一串格子。优先找没有去过的邻格，挖通并把新格子放到末尾。四周都访问过，就从末尾移走当前格，回上一格继续找。"],
      ["怎样顺着源码读？","这就是深度优先回溯。调研第八章的 MarkovJunior 示例用颜色和两条重写规则表示前进与后退。本页用列表实现同一思路，浅蓝色保留已经走完的路，深蓝色是当前路线。"],
      ["为什么只有一条简单路径？","每次只接入一个新格子，每个新格都通过一条边加入旧路。这样不会绕成环。矩形网格四向连通，退回起点且无路可拓展时，每一格都已被访问。"]],
    code:["标记起点，放进栈（后进先出的列表）","重复查看栈顶的当前格","    有尚未访问的邻格时","        选一格，挖通、标记并压栈","    否则弹出栈顶，回到上一格","栈为空时结束"],
    quiz:["回退一步时，应该擦掉什么？",["已挖出的通道","所有已经访问过的标记","当前路线最末尾的格子记录"],2,"回退缩短当前探索路线，保留已挖通道和访问标记。"],
    build(p) {
      const w=p.width,h=Math.round(w*.6),r=random(p.seed),stack=[0],seen=new Set(stack),edges=[],frames=[];
      function save(head,desc){frames.push({path:stack.slice(),n:edges.length,note:[head,desc+" 已访问 "+seen.size+" / "+(w*h)+" 格。"]});}
      save("选择起点","从左上角开始。");
      while(stack.length) {
        const at=stack.at(-1),opts=gridNeighbors(at,w,h).filter(i=>!seen.has(i));
        if(opts.length){
          const pref=opts.filter(k=>Math.abs(k-at)===(p.bias===1?1:w));
          const next=pick(p.bias&&pref.length?pref:opts,r);
          edges.push([at,next]);stack.push(next);seen.add(next);save("向前挖","从未访问的邻格中选一个，新增一段通道。");
        }else{stack.pop();save(stack.length?"回退一步":"全部连通",stack.length?"没有新的邻格，退一步继续找分支。":"栈已清空，保留全部 "+edges.length+" 段通道。");}
      }
      const u=Math.min(574/w,340/h),point=i=>[360+(i%w-(w-1)/2)*u,220+(Math.floor(i/w)-(h-1)/2)*u];
      return withFrames(frames,(c,f)=>{
        rect(c,354-w*u/2,214-h*u/2,w*u+12,h*u+12,"#d5e2f6",12);
        for(let i=0;i<w*h;i++)dot(c,...point(i),u*.115,"#aec3e0");
        for(const [a,b] of edges.slice(0,f.n))line(c,[point(a),point(b)],"#75a6ee",u*.53);
        if(f.path.length>1)line(c,f.path.map(point),blue,u*.53);
        if(f.path.length)dot(c,...point(f.path.at(-1)),u*.22,amber,"white",2);
      },{duration:140,preview:Math.floor(frames.length*.46),edges});
    }
  });
  define({
    id:"bag",chapter:9,name:"洗牌袋与重复",en:"Shuffle Bag",aliases:"抽样 随机 冷却 带权 概率 事件",
    question:"明明有三种随机事件，为什么电话还是会接连响三次？",
    fields:[seedField(2024),range("weight","电话权重",1,6,2,"上排电话权重可调，另外两项各为 1。下排选洗牌袋时每袋各一张。"),
      choice("mode","下排抽取方式",["每三次洗牌","排除上一次"],0,"洗牌袋按轮覆盖三种事件。排除上一次会在每次抽取前移除刚刚发生的事，再按权重抽取。")],
    hint:"观察下排第 3 张和第 4 张牌。一个袋子抽完重新洗牌时，两轮的交界处仍可能重复。",
    theory:[["独立抽样允许连续重复","每次都按当前权重重新抽。电话权重为 2，另外两项各为 1 时，电话概率为一半。上一次的结果对下一次没有影响。"],
      ["怎样改变短期体验？","洗牌袋每轮把三张不同的牌打乱并逐张取出，三次之内一定覆盖全部。排除上一次则直接控制连续重复，三次里也可能只有两种事件。"]],
    code:["上排每次按权重抽一张，再放回","下排选择洗牌袋时","    袋子为空就装入三张不同的牌，再打乱","    抽走一张，直到袋子为空","选择冷却时先排除上一次，再按剩余权重抽"],
    quiz:["洗牌袋上一轮最后一张是电话，新一轮第一张还能是电话吗？",["可以，新一轮又有三张牌","上一轮会自动排除电话","要等两轮"],0,"袋内没有重复，两轮之间允许重复。"],
    build(p) {
      const r=random(p.seed),rb=random(p.seed+1),weights=[p.weight,1,1],names=["电话","晚餐","广播"],a=[],b=[],bag=[];
      function draw(stream,ban=-1) {
        const w=weights.map((x,i)=>ban===i?0:x);
        let v=stream()*sum(w);return w.findIndex(n=>(v-=n)<0);
      }
      const frames=seq(13,i=>{
        if(i){
          a.push(draw(r));
          if(!bag.length)bag.push(...shuffle([0,1,2],rb));
          b.push(p.mode?draw(rb,b.at(-1)):bag.pop());
        }
        return {n:i,note:[i?"第 "+i+" 次":"准备抽取",i?"上排抽到"+names[a.at(-1)]+"，下排抽到"+names[b.at(-1)]+"。"+(!p.mode&&i%3===0?"下排这一袋刚好抽完。":"橙线标出与前一次相同的事件。"):"上排电话概率为 "+(100*p.weight/(p.weight+2)).toFixed(1)+"%。比较两种方法各抽十二次的结果。"]};
      });
      return withFrames(frames,(c,f)=>{
        [a,b].forEach((row,j)=>{
          const y=116+j*171;
          label(c,j?p.mode?"排除上一次":"三张一袋":"独立带权抽取",43,y-43,navy,20,650,"left");
          for(let i=0;i<12;i++){
            const x=43+i*53+(j&&!p.mode?Math.floor(i/3)*4:0),v=row[i],color=[blue,mint,"#9860be"][v];
            rect(c,x,y,46,73,i<f.n?color:"#dfe9fa",8);
            if(i<f.n){
              label(c,names[v],x+23,y+37,"white",16,600);
              if(row[i-1]===v)line(c,[[x+5,y+81],[x+41,y+81]],amber,4);
            }
            if(!j)label(c,i+1,x+23,y+104,slate,14);
          }
          if(j&&!p.mode)for(let k=0;k<4;k++)line(c,[[43+163*k,y+92],[195+163*k,y+92]],"#8095b3",2);
        });
      },{duration:850,a,b});
    }
  });
  define({
    id:"streams",chapter:9,name:"种子与随机流",en:"Random Streams",aliases:"重现 复现 加载 顺序 独立 随机数",
    question:"世界种子完全相同，为什么玩家多走两步，下一间房的颜色就可能变了？",
    fields:[seedField(615),range("extra","额外脚步声",0,4,2,"每次播放脚步声时用掉一个随机数来选音色。"," 次"),
      choice("split","房间和声音",["共用随机流","分开随机流"],0,"分开后，声音只消耗自己的随机数，房间序列的读取位置保持原样。")],
    hint:"保留额外脚步声，只切换到分开随机流。看两排房间读到的数字是否重新对齐。",
    theory:[["种子像一串数的起点","伪随机数生成器每被调用一次，内部状态就向前推进。例子中上排只为房间抽数，下排先抽几次脚步声。色块里的数字是抽到的数值，四舍五入到两位。"],
      ["分开以后能保证什么？","把房间和音效各自的随机状态分开，音效调用就不会消耗房间的序列。重放还要固定算法和输入。玩家移动了钥匙这类事实也需要另行保存。"]],
    code:["参考房间流和实验房间流用同一种子初始化","若选择分流，给音效创建另一条流","每响一次脚步声就读取一次音效使用的流","逐间读取房间数值，按区间分配颜色","比较两排相同房间读取的数值"],
    quiz:["固定种子时，共用一条随机流的音效多抽一次，下一间房一定变色吗？",["一定","可能，两次抽值也可能落在同一颜色区间","必然保持原样"],1,"读取位置会前进。不同数值可能落入同一颜色分组。"],
    build(p){
      const a=random(p.seed),b=random(p.seed),sound=p.split?random(p.seed+429):b;
      const steps=seq(p.extra,sound),reference=seq(6,a),rooms=seq(6,b);
      const frames=seq(7,i=>({n:i,note:[i?"第 "+i+" 间":"准备随机流",i?"参考房间取第 "+i+" 个数，实验房间取第 "+(i+(p.split?0:p.extra))+" 个数。"+(p.split?"声音有自己的序列。":"声音和房间依次取数。"):"两次运行从相同种子开始。下排额外播放 "+p.extra+" 次脚步声。"]}));
      return withFrames(frames,(c,f)=>{
        label(c,"参考 · 直接生成房间",55,60,navy,19,600,"left");
        label(c,"实验 · 先播 "+steps.length+" 次脚步声",55,238,navy,19,600,"left");
        [reference,rooms].forEach((row,j)=>row.forEach((v,i)=>{
          const x=54+104*i,y=90+j*183;
          rect(c,x,y,91,82,i<f.n?[blue,"#238977","#9565bf","#c37738"][Math.floor(v*4)]:"#dce8fa",10);
          if(i<f.n)label(c,v.toFixed(2),x+45,y+41,"white",21,600);
          label(c,"第 "+(i+1+(j&&!p.split?p.extra:0))+" 个",x+45,y+103,slate,15);
        }));
      },{duration:960,rooms,reference});
    }
  });
})();
