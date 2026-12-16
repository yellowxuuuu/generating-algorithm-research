"use strict";
(() => {
  define({
    id:"furniture",chapter:2,name:"家具布局与净空",en:"Spatial Constraints",aliases:"房间 摆放 约束 条件布局",
    question:"桌子放得进房间，玩家还能从门口走到柜子前，拉开抽屉吗？",
    fields:[choice("rule","摆放规则",["只检查重叠","再留出通路","再留出抽屉空间"],2,"每一档会保留前面已有的检查。"),
      range("width","餐桌宽度",2,9,4,"桌面在横向占据的格子数。"," 格"),range("depth","餐桌深度",2,6,3,"桌面在纵向占据的格子数。"," 格")],
    hint:"切到“只检查重叠”，观察餐桌会挡在哪里。再逐条补上通路和抽屉空间要求。",
    theory:[["净空是什么？","家具占用一块地方，人也需要站立和活动的空间。这里把柜子前两格留给抽屉和使用者，称为操作净空。"],
      ["程序怎样选位置？","穷举桌子左上角的所有位置，逐步过滤。每次用广度优先搜索，从入口一圈圈检查四个方向的空地。剩余位置按桌子中心与柜子前方的距离排序，选最近的一种。"],
      ["简化了哪些条件？","图中人物只占一格，按四个方向行走。真实房间还要考虑身体宽度、椅子拉出距离和门板扫过的区域。"]],
    code:["枚举餐桌全部可能的左上角","删去与家具或门口重叠的位置","在每种摆法中，从入口搜索到柜前站位的路径","按所选规则过滤挡路或占用抽屉空间的摆法","从留下的摆法中选出最靠近柜前的一种"],
    quiz:["房间里能放下柜子和桌子，怎样检验抽屉能否顺利拉开？",["只比较家具总面积","检查抽屉移动区域和人的站位","换一张桌面纹理"],1,"开抽屉要给活动部件和人都留出空间。"],
    build(p) {
      const w=13,h=8,entry=6+7*w,target=6+2*w,front=[5+w,6+w,7+w,5+2*w,6+2*w,7+2*w];
      const fixed=new Set([5,6,7,0,1,13,14,26,27,64,77,90]);
      const options=[];
      for(let y=0;y<=h-p.depth;y++)for(let x=0;x<=w-p.width;x++){
        const occupied=new Set(seq(p.depth*p.width,i=>x+i%p.width+(y+Math.floor(i/p.width))*w));
        if(occupied.has(entry)||[...fixed].some(i=>occupied.has(i)))continue;
        const path=route(w,h,entry,target,k=>fixed.has(k)||occupied.has(k));
        options.push({x,y,path,clear:!front.some(i=>occupied.has(i)),dist:Math.hypot(x+p.width/2-6.5,y+p.depth/2-2)});
      }
      options.sort((a,b)=>a.dist-b.dist);
      const frames=seq(p.rule+1,i=>{
        const possible=options.filter(o=>i===0||o.path.length&&(i===1||o.clear)),best=possible[0];
        const reason=!best?"缩小餐桌再试。":!best.path.length?"餐桌堵住了柜前站位或通路。":!best.clear?"可以走到柜前，桌边仍会挡住抽屉。":"可以走到柜前，也能拉开抽屉。";
        return {best,note:[["避免重叠","检查通路","预留净空"][i],possible.length+" 种摆法通过检查。"+reason]};
      });
      if(frames.length===1)frames.unshift({note:["确定边界","固定门、沙发和柜子，绿色入口通向柜子正前方的站位。"]});
      return withFrames(frames,(c,{best})=>{
        const u=42;c.translate(87,46);
        const at=k=>[(k%w+.5)*u,(Math.floor(k/w)+.5)*u];
        rect(c,-6,-6,w*u+12,h*u+12,"#6c81a1",9);
        for(let i=0;i<w*h;i++)rect(c,i%w*u,Math.floor(i/w)*u,u-.8,u-.8,"#f6f1e9");
        rect(c,5*u,0,3*u,u,"#b58760",5);label(c,"柜子",6.5*u,.5*u,"#fff");
        rect(c,0,0,2*u,3*u,"#91b4cc",9);label(c,"沙发",u,1.5*u,navy);
        rect(c,12*u,4*u,u,3*u,"#b99877",5);
        rect(c,5*u,u,3*u,2*u,"#ffc77580",3,"#dd9d41");
        label(c,"抽屉净空",6.5*u,1.5*u,"#ab620f",16);
        dot(c,...at(target),7,amber);
        rect(c,6*u,7.85*u,u,12,mint);label(c,"入口",6.5*u,8*u+23,mint,17,600);
        if(!best)return;
        rect(c,best.x*u+1,best.y*u+1,p.width*u-2,p.depth*u-2,"#6589d9",12,"#4667ab");
        label(c,"餐桌",(best.x+p.width/2)*u,(best.y+p.depth/2)*u,"white",20,650);
        if(best.path.length)line(c,best.path.map(at),mint,5,true);
        else tag(c,"通路受阻",6.5*u,6.7*u,coral,"#fff",112);
        dot(c,...at(entry),10,mint,"white",3);
      });
    }
  });
  define({
    id:"poisson",chapter:2,name:"泊松圆盘采样",en:"Poisson Disk Sampling",aliases:"树木 散布 生态 采样 点",
    question:"随机种一片树林，怎样让树的位置自然，又给每棵树留够生长空间？",
    fields:[seedField(31),range("dist","最小间距",24,80,43,"任意两棵树中心允许的最小距离。虚线圆表示最近一棵树的排斥范围。"," 单位"),
      range("tries","每点尝试次数",2,30,18,"一个活跃点连续尝试这么多次都失败，就移出活跃列表。"," 次")],
    hint:"固定种子，把间距翻倍。看看同一块地能放下的树木数量会怎样变化。",
    theory:[["怎样防止树挤成一团？","先放一棵树，把它加入活跃列表。选一棵活跃树，在离它一到两倍最小间距的环带里随机试一个新点。离任何树太近就丢弃。"],
      ["怎样让树林长满？","新树也有机会成为下一次扩展的起点。连续尝试失败的树退出列表。本例逐点检查距离，调研中的 Bridson 算法用背景格网加速邻近查询。"]],
    code:["随机放入第一个样本，加入活跃列表","只要列表仍有点","    随机选一个活跃点","    在半径 r 到 2r 的环带内按面积均匀取点","    接受落在地内且离所有点至少 r 的候选","    连续尝试失败达到上限就停用该活跃点"],
    quiz:["最小间距为 40，新点离出发树 53，离另一棵树 28。能种吗？",["能，53 大于 40","要丢弃，28 小于 40","再抽一次种子决定"],1,"最小间距约束每一对树。"],
    build(p){
      const r=random(p.seed),d=p.dist,points=[[r()*570,r()*304]],open=[points[0]];
      while(open.length){
        const a=pick(open,r);let ok=false;
        for(let j=0;j<p.tries;j++){
          const angle=2*Math.PI*r(),len=d*Math.sqrt(1+3*r());
          const x=a[0]+len*Math.cos(angle),y=a[1]+len*Math.sin(angle);
          if(x<0||x>570||y<0||y>304||points.some(q=>Math.hypot(x-q[0],y-q[1])<d))continue;
          points.push([x,y]);open.push(points.at(-1));ok=true;break;
        }
        if(!ok)open.splice(open.indexOf(a),1);
      }
      const n=clamp(points.length,2,22);
      const frames=seq(n,i=>{
        const end=1+Math.round(i*(points.length-1)/(n-1));
        if(i&&points.length===1)return {end,note:["尝试用尽","第一棵树周围的候选都未通过检查。增加每点尝试次数，让程序多找几次。"]};
        return {end,note:[i===n-1?"散布完成":"扩展树林","已有 "+end+" 棵树，任意两棵的中心相距至少 "+d+" 单位。"+(i===n-1?"所有活跃点都已用完。":"蓝色虚线圈内会拒绝新点。")]};
      });
      return withFrames(frames,(c,{end})=>{
        c.translate(75,68);rect(c,-24,-28,618,360,"#e1f2df",28,"#badaba");
        for(const [x,y] of points.slice(0,end)){
          const k=Math.min(1,d/34);
          dot(c,x+2,y+3,12*k,"#28784c24");
          dot(c,x,y,11*k,"#338969");dot(c,x-2,y-3,8*k,"#62b06e");dot(c,x-4,y-5,4*k,"#92d182");
        }
        const q=points[end-1];c.setLineDash([5,4]);dot(c,...q,d,"#3968ee10",blue,2);c.setLineDash([]);dot(c,...q,5,blue,"white");
      },{duration:480,points});
    }
  });
  define({
    id:"lsystem",chapter:2,name:"L 系统分枝",en:"L-system",aliases:"植物 递归 树木 文法 重写",
    question:"只写一条分枝规则，怎样让一根小树枝长成一整棵树？",
    fields:[range("degree","分枝角度",10,55,27,"左右分枝各偏离主干的角度。","°"),
      range("depth","重写轮数",1,7,5,"每轮把所有枝梢同步换成一段枝干和新梢。"," 轮"),
      range("ratio","枝长比例",50,82,70,"下一层枝条长度占上一层的比例。","%")],
    hint:"只改变角度。比较枝条数量和树冠宽度，看看它们分别由哪个参数控制。",
    theory:[["先写符号，再画枝条","L 系统是一种并行改写字符串的方法。这里用 X 表示新梢，每轮把所有 X 同时换成 F[+X][-X]X。F 向前画，正负号左右转，方括号表示保存和恢复分枝点。"],
      ["为什么很快就茂密了？","一个新梢换出三个新梢，每次都按比例缩短。画布按完整树形自动缩放。真实植物的日照、重力和相互遮挡还需要各自的规则。"]],
    code:["初始字符串 = X","每轮同时把所有 X 替换成 F[+X][-X]X","从树根朝上解释字符串","    F 画一段枝条，后续步长乘枝长比例","    [ 保存位置、方向和步长，] 恢复","    + 和 − 各向一侧转动，X 画新梢"],
    quiz:["一轮后有 3 个新梢，再重写一轮有几个？",["6 个","9 个","12 个"],1,"每个 X 都在同一轮生成 3 个 X，3 × 3 = 9。"],
    build(p) {
      let word="X";
      const frames=seq(p.depth+1,i=>{
        if(i)word=word.replaceAll("X","F[+X][-X]X");
        let x=0,y=0,d=0,len=1;const stack=[],lines=[],tips=[];
        for(const ch of word){
          if(ch==="[")stack.push([x,y,d,len]);
          if(ch==="]")[x,y,d,len]=stack.pop();
          if(ch==="+"||ch==="-")d+=(ch==="+"?1:-1)*p.degree*Math.PI/180;
          if(ch==="X")tips.push([x,y]);
          if(ch==="F"){
            const a=x+Math.sin(d)*len,b=y-Math.cos(d)*len;
            lines.push([[x,y],[a,b],len]);x=a;y=b;len*=p.ratio/100;
          }
        }
        return {lines,tips,note:[i?"第 "+i+" 轮":"仅有一个新梢",i?"画出 "+lines.length+" 段枝干，留下 "+tips.length+" 个新梢。每个新梢都能在下一轮继续分枝。":"这里的一个绿点代表规则中的 X。播放后，每个 X 会同时长出三个新梢。"]};
      });
      const {lines}=frames.at(-1),scale=Math.min(314/Math.max(...lines.map(a=>-a[1][1])),314/Math.max(.1,...lines.map(a=>Math.abs(a[1][0]))));
      return withFrames(frames,(c,f)=>{
        c.translate(360,375);line(c,[[-110,0],[110,0]],"#acc4ac",3);
        for(const [a,b,len] of f.lines)line(c,[a.map(x=>x*scale),b.map(x=>x*scale)],len>.45?"#8e6240":"#478057",Math.max(1,len*10));
        for(const [x,y] of f.tips)dot(c,x*scale,y*scale,clamp(26/Math.sqrt(f.tips.length),2.6,10),"#36a272c9");
      },{duration:1100});
    }
  });
})();
