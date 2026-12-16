"use strict";
// Chapter summaries teach one new question from each source note. Each step names
// the visual change and its cause. The original text remains in the reader below.
const guide=[
  {
    title:"一条河怎样找到大海？",concept:"Voronoi 分区",lead:"画地图时，河水得沿下坡流。点岛上的一块地当源头，看它从哪里入海。",start:2,
    steps:[
      ["按距离分区","把每处土地分给最近的圆点，就得到一块块多边形。共用一段边的两块地才算邻居。"],
      ["从海边向内数","海水为 0 级，岸边为 1 级。每向内跨一条边加一级，形成这座岛的高度。"],
      ["沿低处入海","每次流向低一级的邻居。有多条下坡路时，这里偏向东南方。"]
    ],
    quiz:["离海最近要跨 4 条边，按图中规则几步入海？",["恰好 4 步","取决于多边形面积"],0,"每跨一条边正好降一级。真实河道还会受坡度和洼地影响。"],
    draw:atlas.render
  },
  {
    title:"一面墙能长出多少扇窗？",concept:"形状文法",lead:"给整条街盖房子时，楼有宽有窄。试着加两列，看窗户和入口怎么排。",start:2,
    steps:[
      ["给立面划列","每增加一列就多一段墙。这里每列的宽度相同，便于重复使用窗框。"],
      ["把墙分成三层","楼层和列交叉，每个小格都能放一个部件。给底层中央留一个入口。"],
      ["用部件填格子","把入口那格换成门，其余全换成窗。门窗的位置由父区域决定。"]
    ],
    quiz:["增加两列，保留一扇门，整栋楼增加几扇窗？",["2 扇","6 扇"],1,"每列有三层。两列多出六个格子，门的总数保持一扇。"],
    draw:drawings.facade
  },
  {
    title:"同一束花，怎样讲出悬念？",concept:"事件与揭示顺序",lead:"同样三件事，换个出场顺序就能留下悬念。按幕揭开画面，猜猜花的来历。",start:1,
    steps:[
      ["按时间讲述","访客送花，小林把花放进厨房，你在镜中看见花。钟表记下每件事发生的时间。"],
      ["先让结果出现","开场给你看镜子，再回到送花那一刻。你先有疑问，再得到一个解释。"],
      ["把来历藏到最后","先找出花在哪儿，最后才看到送花人。变的是观众知道真相的时刻。"]
    ],
    quiz:["倒叙剪辑后，哪个记录应当保持原样？",["访客送花的时间","第一幕展示的场景"],0,"每件事的时间戳属于世界历史。镜头可以按另一种次序展示它们。"],
    draw:drawings.narrative
  },
  {
    title:"转眼之间，客厅哪里变了？",concept:"变化盲视",lead:"记住画面 A，切换到 B，再点出变动的物件。可来回比较。",start:0,
    steps:[
      ["记住客厅","看一眼挂画、时钟、台灯和绿植。先选一个你觉得容易记住的细节。"],
      ["隔一下再看","短暂遮挡打断了连续的视觉线索。切换画面，找找哪件物品变了。"],
      ["对照答案","绿色框标出变化。再切换一次，看看知道位置后是否更容易察觉。"]
    ],
    quiz:["怎样单独比较短暂遮挡的影响？",["同时更换物件和房间","固定前后两图，只改遮挡时长"],1,"保持变化位置和内容一致，才容易分辨遮挡的影响。这次小游戏只供体验。"],
    draw:drawings.room
  },
  {
    title:"怎样从答案倒推出一道谜题？",concept:"反向生成",lead:"随手摆放的箱子可能卡在墙角。试着从终点反推，再播放解法。",start:1,
    steps:[
      ["先摆好答案","木箱已经在绿圈上。蓝色玩家站在箱子左边，四周深色砖块代表墙。"],
      ["逆向拉出题面","制题时让玩家边退边拉，必要时走到箱子另一侧。每一步都给玩家留出站位。"],
      ["正向验证解法","倒放行动顺序，拉箱变成推箱。这份记录就给出了一条合法解法。"]
    ],
    quiz:["手里有一条合法解，能证明什么？",["这道题至少有一个解","所有人都觉得难"],0,"还可能有捷径。要了解难度，可以继续搜索其他解，或请人试玩。"],
    draw:boards.puzzle
  },
  {
    title:"怎样教程序挑一张地图？",concept:"奖励函数",lead:"程序靠分数挑地图。点深色墙开门，再换评分规则，看它更偏爱哪条路。",start:1,
    steps:[
      ["从隔开的地图开始","蓝点要走到星星，每步只能上下左右走一格。墙把两边隔开，得 0 分。"],
      ["只奖励连通","只要走得到就给 10 分。门朝上挪几格，最短路改变，得分仍相同。"],
      ["再奖励长路线","连通后每多走一步多得一分。试试把门移到墙角，看看程序为何偏爱绕路。"]
    ],
    quiz:["希望玩家少绕路，哪种评分更合适？",["通路越长分越高","先保证连通，再奖励少走几步"],1,"评分会引导程序选图。这里直接计算得分，演示的是训练中的反馈环节。"],
    draw:boards.reward
  },
  {
    title:"怎样留下四种不同的好地图？",concept:"质量多样性",lead:"只挑金币最多的地图，玩法容易重复。点一张图，再加一批，看看哪张能入选。",start:2,
    steps:[
      ["全体只选一个","所有地图一起比金币数，最后只剩一张。蓝点是入口，绿点是出口。"],
      ["按地图特征分组","横向按是否绕路分，纵向按有没有水分，先给每类放入第一张图。蓝色水格无法通行。"],
      ["每类留下最高分","加入第二批后，新图只挑战同类的金币纪录。这样能留下四张各有特点的地图。"]
    ],
    quiz:["新图有 4 枚金币，同组已有 3 枚，全场最高为 6 枚。会入选吗？",["会，同组分数更高","会被全场第一淘汰"],0,"这里只在同类里竞争。换一组分类标准，就会得到不同的收藏。"],
    draw:boards.collection
  },
  {
    title:"怎样让两句话里的名字一致？",concept:"Tracery 临时绑定",lead:"两句话都在写同一个送花人。点“再写一封”，看两次填入的名字是否一致。",start:0,
    steps:[
      ["两个位置各抽一次","两个空位都要求填人名。分别抽取时可能填出两个人，这里挑了一次冲突给你看。"],
      ["一封信共用一个名字","先选定角色，再用 push_rules 临时保存。展开两句话时都读这个名字。"],
      ["写完再释放","用 pop_rules 恢复原有规则，下一封信可以选新人。人物知道的事实还要另存。"]
    ],
    quiz:["什么时候应该释放这次临时保存的名字？",["写完第一句","整封信写完后"],1,"第二句还要用这个名字。这里模拟作用范围，原实现入口在本章调研原文里。"],
    draw:drawings.letter
  },
  {
    title:"种子固定了，门为什么还会错开？",concept:"区块依赖",lead:"玩家从哪边进城，哪边就先生成。交换生成顺序，看看门的位置由谁决定。",start:1,
    steps:[
      ["两区各自决定","西区的种子让它选第 2 行，东区选第 4 行。单独重算都稳定，两条路却错开了。"],
      ["后来的迁就先来的","先生成的区块定门位，另一边照着接。路接通了，交换顺序还会换位置。"],
      ["共用边界记录","给这条边一个固定编号，两边都读取同一条记录。这个例子里门总在第 3 行。"]
    ],
    quiz:["希望从东进和从西进都得到同一扇门，应固定哪一项？",["只固定区块内部的种子","双方共享的边界决定"],1,"共用边界记录能消除这处顺序依赖。玩家后来开过门的状态还要另存。"],
    draw:boards.seams
  }
];
function initialGuide(n){
  return {step:guide[n-1].start,source:atlas.peaks[0].id,cols:5,reveal:1,target:1,flipped:false,
    guess:-1,found:false,frame:5,hole:3,bucket:0,limit:8,round:0,order:false,answer:-1};
}
function guideStep(n,s,step){
  s.step=step;
  if(n===3)s.reveal=1;
  if(n===4){s.flipped=step!==0;s.guess=-1;s.found=false;}
  if(n===5)s.frame=step===0?0:5;
  if(n===7&&step===1)s.limit=4;
  if(n===7&&step===2&&s.limit===4)s.limit=8;
}
function guideAction(n,s,action,value){
  switch(action){
    case "land":s.source=value;break;
    case "spring":{
      const k=atlas.peaks.findIndex(t=>t.id===s.source);
      s.source=atlas.peaks[(k+7)%atlas.peaks.length].id;break;
    }
    case "width":s.cols=clamp(s.cols+value,3,7);break;
    case "reveal":s.reveal=s.reveal%3+1;break;
    case "flip":if(s.step===0)s.step=1;s.flipped=!s.flipped;break;
    case "object":if(s.step===0){guideStep(n,s,1);break;}if(s.step===1){s.guess=value;s.found=value===s.target;}break;
    case "another":s.target=(s.target+1)%4;guideStep(n,s,0);break;
    case "pull":if(s.step!==1||s.frame===5)s.frame=0;s.step=1;s.frame++;break;
    case "push":if(s.frame===0)s.frame=5;s.step=2;s.frame--;break;
    case "gap":s.hole=value;if(!s.step)s.step=1;break;
    case "bucket":s.bucket=value;break;
    case "batch":s.step=2;s.limit=s.limit===12?4:s.limit+4;break;
    case "letter":s.round++;if(s.step===2)s.step=1;break;
    case "order":s.order=!s.order;break;
  }
}
function guideControls(n,s){
  const btn=(a,label,v=0,disabled=false)=>`<button type="button" data-op="${a}" data-v="${v}" ${disabled?"disabled":""}>${label}</button>`;
  switch(n){
    case 1:{
      const p=atlas.river(s.source),m=p.length-1;
      return [s.step===0?"白线划开相邻区域":s.step===1?"选中高度 · "+m+" 级":"从 "+m+" 级到海面，共跨 "+m+" 条边",btn("spring","换个源头")];
    }
    case 2:return ["立面宽度 · "+s.cols+" 列",btn("width","减少两列",-2,s.cols===3)+btn("width","增加两列",2,s.cols===7)];
    case 3:return ["已揭开 "+s.reveal+" / 3 幕",btn("reveal",s.reveal===3?"从头揭晓":"揭开下一幕")];
    case 4:{
      const answer=["画里的太阳换了位置","灯罩从橙色变成了蓝色","绿植开花了","时针转向了另一边"][s.target];
      const text=s.step===2||s.found?answer:s.guess>=0?"这个物件保持原样，再对照一次。":s.step===0?"先记住画面中的物件":"点出变动的物件";
      return [text,btn("flip",s.flipped?"看 A":"看 B")+btn("another","换一道")];
    }
    case 5:return [s.step===0?"从完成状态开始":s.step===1?"逆推 "+s.frame+" / 5 步":s.frame?"正向还剩 "+s.frame+" 步":"木箱已回到终点",btn("pull",s.step===1&&s.frame<5?"再退一步":"从终点逆推")+btn("push",s.frame===0?"重走解法":"正走一步")+btn("auto",s.playing?"暂停":"播放解法")];
    case 6:return [s.step===0?"点墙开门":s.step===1?"只看能否到达":"10 分 + 最短步数",btn("gap",s.hole===3&&s.step?"门移到墙角":"门移到中央",s.hole===3&&s.step?0:3)];
    case 7:{
      const k=s.bucket,m=boards.best(s.limit)[k];
      return [s.step===0?"共比较 "+s.limit+" 张图":(k<2?"旱地":"有水")+" · "+(k%2?"绕路":"直走")+" · "+(s.step===1?boards.archive[k].points:m.points)+" 枚金币",btn("batch",s.limit===12?"回到首批":"再评 4 张")];
    }
    case 8:return [s.step===0?"各抽一次":s.step===1?"共用同一名字":"名字可重新抽取",btn("letter","再写一封")];
    case 9:return [s.order?"先建东区，再建西区":"先建西区，再建东区",btn("order","交换顺序")];
  }
}
