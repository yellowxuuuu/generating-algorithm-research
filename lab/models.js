"use strict";
(() => {
  define({
    id:"ik",chapter:5,name:"逆运动学",en:"Inverse Kinematics",aliases:"IK 手臂 动画 关节",
    question:"知道手要碰到哪里，程序怎样反推出手肘应该弯多少？",
    fields:[range("x","目标水平距离",30,385,244,"肩膀到目标点的水平距离。"," cm"),
      range("y","目标相对高度",-125,125,45,"正值表示目标在肩膀上方。"," cm"),
      range("len","每节连杆长度",75,175,144,"教学机械臂的两节一样长。总长度决定最远能伸到哪里。"," cm")],
    hint:"把目标水平距离拉到最大。观察橙色目标和蓝色末端之间的空隙，试试加长连杆。",
    theory:[["从末端往回算","把机械臂看成肩、肘、手三个点和两条固定长度的线段。已知目标与肩膀，肘部必须同时位于以这两个点为圆心的圆上。这里选偏下的一处交点。"],
      ["够不到时怎么办？","两节完全伸直时距离最远。目标再远就把末端放在指向目标的最远点。游戏角色还可以向前迈步或移动肩膀。"]],
    code:["求肩膀指向目标的单位方向 u 和距离 d","末端距离 = min(d, 两节总长)","把末端放在 u 方向的这个距离上","取肩膀和末端的中点 M","偏移 = √(单节长度² − 末端距离² / 4)","肘部 = M + 垂直于 u 的单位向量 × 偏移"],
    quiz:["两节各长 100 cm，目标距肩膀 230 cm，手与目标至少相差多少？",["0 cm","15 cm","30 cm"],2,"伸直时最多 200 cm，还差 30 cm。"],
    build(p){
      const frames=seq(21,i=>{
        const t=i/20,x=lerp(40,p.x,t),y=lerp(50,p.y,t),d=Math.hypot(x,y),reach=Math.min(d,2*p.len);
        const u=x/d,v=-y/d,k=Math.sqrt(Math.max(0,p.len**2-(reach/2)**2));
        const elbow=[u*reach/2-v*k,v*reach/2+u*k],end=[u*reach,v*reach];
        return {elbow,end,x,y,reach,note:[d>reach?"超出范围":"可以触及","目标距离 "+d.toFixed(1)+" cm，连杆总长 "+p.len*2+" cm。"+(d>reach?"还差 "+(d-reach).toFixed(1)+" cm。":"肘部弯曲，让末端正好落在目标上。")]};
      });
      return withFrames(frames,(c,f)=>{
        const pt=([x,y])=>[195+x*1.01,201+y*1.01],a=pt([0,0]),b=pt(f.elbow),d=pt(f.end),g=pt([f.x,-f.y]);
        line(c,[a,g],"#9eb4d7",2,true);
        line(c,[a,b],"#304e85",23);line(c,[b,d],"#4276e1",19);
        for(const point of [a,b,d])dot(c,...point,12,"#fff",blue,5);
        dot(c,...g,20,null,amber,3);dot(c,...g,5,amber);
        label(c,"肩",a[0]-31,a[1],navy,19,650);
        label(c,"肘",b[0],b[1]+30,navy,19,650);
        label(c,"目标",g[0],g[1]-39,"#af611f",18,600);
      },{duration:115});
    }
  });

  let audio;
  function sample(p,t){
    return Math.exp(-t/p.decay)*(.65*Math.sin(2*Math.PI*p.hz*t)+.25*Math.sin(2*Math.PI*p.hz*2.62*t)+.1*Math.sin(2*Math.PI*p.hz*4.1*t))*p.strength/100;
  }
  define({
    id:"sound",chapter:5,name:"碰撞声音合成",en:"Modal Synthesis",aliases:"声音 音频 振动 撞击 模态",
    question:"同一个杯子轻敲和重敲时，声音为什么有相似的音高和不同的响度？",
    fields:[range("hz","基础频率",150,850,360,"每秒振动次数，频率越高，听到的音通常越高。"," Hz",10),
      range("decay","衰减时间",.1,.8,.3,"经过这段时间，振幅包络剩初始值的约 37%。"," 秒",.1),
      range("strength","敲击力度",10,100,65,"同时缩放三组振动的振幅。试听音量已统一降低。","%")],
    hint:"点击试听，再只改衰减时间。留意尾音能持续多久，以及波形外沿的变化。",
    theory:[["一次敲击怎样变成波形？","物体能以多种方式振动，每一种称为一个模态。这里把三条不同频率的正弦波按 65%、25%、10% 混合，再乘一条逐渐变小的曲线。"],
      ["图和耳朵各看什么？","上图用前 12 毫秒显示细节，下图用两秒显示音量起伏的外沿，也叫包络。频率比和力度都是教学设定，真实材质需要测量各个模态。"]],
    code:["依次计算每个采样时刻 t","    把三个不同频率的正弦波按权重相加","    样本 = 力度 × 合成波 × exp(−t / 衰减时间)","将样本送到浏览器播放"],
    quiz:["想让尾音拖得更久，优先调哪一项？",["提高频率","增加衰减时间","降低力度"],1,"衰减时间越长，振幅下降得越慢。"],
    sound(p){
      audio??=new AudioContext();audio.resume();
      const buf=audio.createBuffer(1,Math.floor(audio.sampleRate*2),audio.sampleRate),arr=buf.getChannelData(0);
      for(let i=0;i<arr.length;i++)arr[i]=.22*sample(p,i/audio.sampleRate)*Math.min(1,(arr.length-i)/500);
      const source=audio.createBufferSource();source.buffer=buf;source.connect(audio.destination);
      const start=audio.currentTime;
      source.start(start);
      return {position:()=>clamp((audio.currentTime-start)/buf.duration,0,1),stop:()=>source.stop()};
    },
    build(p){
      const frames=seq(31,i=>({t:i/15,note:["敲击后 "+(i/15).toFixed(2)+" 秒","振幅包络已降至起始值的 "+(100*Math.exp(-i/15/p.decay)).toFixed(1)+"%。点“试听合成音”可听到完整的两秒声音。"]}));
      return withFrames(frames,(c,f)=>{
        label(c,"振动细节 · 前 12 毫秒",50,49,slate,17,550,"left");
        line(c,[[50,140],[670,140]],"#abc2e4",1);
        line(c,seq(1001,i=>[50+i*.62,140-92*sample(p,.012*i/1000)]),blue,2.5);
        label(c,"振幅包络 · 2 秒",50,246,slate,17,550,"left");
        const env=t=>379-p.strength*Math.exp(-t/p.decay);
        const points=seq(601,i=>[50+i*620/600,env(i/300)]);
        poly(c,[[50,379],...points,[670,379]],"#4fbda652");line(c,points,mint,3);
        const x=50+310*f.t;line(c,[[x,267],[x,379]],amber,2);dot(c,x,env(f.t),6,amber,"white");
        [0,1,2].forEach(i=>label(c,i+" s",50+310*i,400,slate,15));
      },{duration:100,preview:5});
    }
  });

  define({
    id:"lock",chapter:5,name:"钥匙、门与捷径",en:"State Search",aliases:"任务图 规则 谜题 BFS 可达性 最短路",
    question:"地图上的房间都相通，为什么玩家仍有可能永远拿不到开门的钥匙？",
    fields:[choice("key","钥匙位置",["书房","上锁的厨房","玄关"],0,"走进钥匙所在的房间就自动获得钥匙。"),
      choice("shortcut","客厅到出口",["封闭","开放捷径"],0,"开放后可以从客厅直接到出口。"),
      choice("must","验证目标",["找到任意出口路线","检查能否绕过厨房"],0,"第二个目标会在搜索中禁用厨房，找一条绕行解。")],
    hint:"把钥匙放进上锁的厨房。先看搜索停在哪里，再打开捷径，比较通关和完成取钥匙任务的区别。",
    theory:[["同一个房间为什么要搜两遍？","搜索状态包含位置和是否有钥匙。第一次到客厅时，厨房上锁。去书房拿到钥匙后，回到客厅就多了一条能走的路。"],
      ["怎样验证玩家必经某处？","先找到通关路线，再临时禁止进入厨房并重做搜索。若仍可到出口，就找到了一条绕过厨房的捷径。这个结论依赖图上列出的全部行动规则。"]],
    code:["从 (玄关, 是否拿到钥匙) 开始排队","依次取出队首状态","    逐个检查相邻房间，按规则跳过禁用房间或锁门","    抵达钥匙位置就更新持物状态","    把未搜索过的位置与持物组合放到队尾","抵达出口时回溯路径，队列耗尽则无解"],
    quiz:["玩家拿钥匙后回到客厅，这次为什么还能继续搜索？",["房间的名字变了","持有钥匙，能走的门变了","程序忘记已经来过"],1,"同一位置加上不同持物，构成两个有不同后续行动的状态。"],
    build(p){
      const pts=[[85,223],[277,223],[277,81],[484,321],[629,178]],names=["玄关","客厅","书房","厨房","出口"];
      const links=[[0,1],[1,2],[1,3],[3,4]];if(p.shortcut)links.push([1,4]);
      const key=[2,3,0][p.key],q=[{at:0,has:key===0,path:[0]}],seen=new Set();
      let result=null;
      for(let i=0;i<q.length;i++){
        const a=q[i];if(a.at===4){result=a;break;}
        if(seen.has(a.at+":"+a.has))continue;seen.add(a.at+":"+a.has);
        for(const edge of links)if(edge.includes(a.at)){
          const next=edge[0]+edge[1]-a.at;
          if(next===3&&(p.must||!a.has))continue;
          q.push({at:next,has:a.has||next===key,path:[...a.path,next]});
        }
      }
      const path=result?.path||[0,1,2,1];
      const frames=path.map((at,i)=>({at,path:path.slice(0,i+1),has:path.slice(0,i+1).includes(key),
        note:["到达"+names[at],at===key?"捡起钥匙。回到客厅时，搜索状态会保留这个变化。":at===4?"抵达出口，共走 "+i+" 步。"+(path.includes(3)?"这条路经过厨房。":"这条路绕开了厨房。"):"当前在"+names[at]+"。蓝线显示"+(result?"找到的通关路径。":"尝试过的一段路线。")]}));
      if(!result)frames.push({...frames.at(-1),note:["搜索结束",p.must?"禁用厨房后没有通路。切回第一项，核对原图是否有解。":"钥匙锁在厨房里面，玩家无法进入厨房，出口也就无法到达。"]});
      return withFrames(frames,(c,f)=>{
        for(const [a,b] of links)line(c,[pts[a],pts[b]],"#aec3e3",5);
        if(f.path.length>1)line(c,f.path.map(k=>pts[k]),blue,5);
        pts.forEach(([x,y],i)=>{
          rect(c,x-48,y-26,96,52,f.at===i?blue:"white",12,f.at===i?blue:"#b8cce9");
          label(c,names[i],x,y,f.at===i?"white":navy,20,600);
          if(!f.has&&i===key)keyShape(c,x,y-42,1.3);
        });
        tag(c,p.must?"禁用":f.has?"能开门":"上锁",392,274,f.has&&!p.must?mint:coral,"white",79);
        tag(c,f.has?"已获得钥匙":"尚未取钥匙",150,370,f.has?mint:slate,"white",148);
      },{reachable:!!result});
    }
  });

  define({
    id:"markov",chapter:6,name:"马尔可夫地块生成",en:"Markov Chain",aliases:"训练样本 条件概率 学习 关卡",
    question:"给程序看一小段海岸，它能从例子里学出下一格更可能出现什么吗？",
    fields:[seedField(106),choice("source","示例地形",["长段沙滩","破碎海岸","只有草地"],0,"样本里每对相邻地块都会贡献一次转移计数。"),
      range("length","生成长度",6,20,15,"序列的第一个地块取自样本开头。"," 格")],
    hint:"换成“只有草地”。即使掷骰子换种子，模型还能生成海水吗？",
    theory:[["怎样从样本学习？","把一行地块从左向右读。每遇到一格沙滩，就记录它右边是哪种地块。把各类次数除以这行的总次数，就得到给定当前地块时的下一格概率。"],
      ["记住一格的代价","本例用一阶马尔可夫链，只看前一格。它能学到局部相邻关系，整张地图的通路和起终点还需要额外检查。笔记中的多维方法会参考更多相邻位置。"]],
    code:["遍历样本中的相邻对 (a, b)","    计数[a][b] 加一","把每行的计数除以该行总数","从样本首格开始","    根据上一格对应的概率抽出下一格"],
    quiz:["样本中沙滩之后出现了 3 次草地和 1 次海水。给定沙滩，下一格是草地的概率是多少？",["25%","50%","75%"],2,"只数沙滩后面有下一格的情况，3 除以 4 得到 75%。"],
    build(p){
      const src=["000111112211111000","010121012101201010","222222222222222222"][p.source].split("").map(Number);
      const counts=seq(3,()=>[0,0,0]),r=random(p.seed),out=[src[0]],colors=["#42a1e5","#eeb857","#5db783"],names=["海水","沙滩","草地"];
      for(let i=1;i<src.length;i++)counts[src[i-1]][src[i]]++;
      const frames=seq(p.length,i=>{
        const prev=out.at(-1),row=counts[prev],total=sum(row);
        if(i){
          let v=r()*total;
          out.push(row.findIndex(a=>(v-=a)<0));
        }
        return {prev,out:out.slice(),note:[i?"续写第 "+(i+1)+" 格":"读取样本",i?"给定"+names[prev]+"，抽中"+names[out.at(-1)]+"。这次转移在样本中出现 "+row[out.at(-1)]+" 次，共 "+total+" 次可参考。":"统计相邻地块，第一格从样本开头取。下面的条形表示下一格的概率。"]};
      });
      return withFrames(frames,(c,f)=>{
        function strip(a,n,y){
          const u=Math.min(40,604/n);
          for(let i=0;i<n;i++)rect(c,360+(i-n/2)*u,y,u-2,39,colors[a[i]]||"#d9e6f7",5);
        }
        label(c,"示例地形",61,49,slate,17,600,"left");strip(src,src.length,72);
        label(c,"给定"+names[f.prev]+"，下一格的概率",61,147,navy,18,600,"left");
        const row=counts[f.prev];
        row.forEach((v,j)=>{
          const rate=v/sum(row),y=187+j*40;
          label(c,names[j],90,y,navy,17);rect(c,147,y-8,420,16,"#dde8fa",8);
          if(rate)rect(c,147,y-8,420*rate,16,colors[j],8);
          label(c,Math.round(rate*100)+"%",607,y,navy,17,600);
        });
        label(c,"生成结果",61,324,slate,17,600,"left");strip(f.out,p.length,346);
      },{duration:820});
    }
  });
  define({
    id:"memory",chapter:6,name:"世界模型与状态记忆",en:"World Memory",aliases:"水龙头 画面 视野外 演化 记忆",
    question:"离开时水龙头还在滴水，十秒后再进门，水杯应该是什么样？",
    fields:[choice("type","回访依据",["复用离开时的画面","按状态推进时间"],0,"左边按流量计算参考值，右边按选定策略给出回访结果。"),
      range("rate","每秒注水量",0,20,8,"水杯最多容纳 200 毫升，满后水位保持不变。"," mL"),
      range("wait","离开时间",2,15,10,"观察者离开后经过的时间。"," 秒")],
    hint:"把流量设为零，再比较两种方案。只看静止场景，能判断模型有没有推进时间吗？",
    theory:[["回头看，应该看到变化吗？","保存旧画面适合找回离开时的外观。水杯是动态对象，还要根据水流和时间更新水量。实验把两种记忆策略写成简单规则，方便对照。"],
      ["怎样检验世界模型？","世界模型根据先前观察和动作预测接下来会看到什么。用已知初始水量、流量和离开时长计算参考值，再核对回访画面。这里演示的是检验方法，页面只运行算术和绘图。"]],
    code:["保存离开时的水量 40 mL","参考值 = min(200, 40 + 每秒注水量 × 经过秒数)","旧画面策略始终显示 40 mL","状态策略按经过时间更新","回访时比较两杯的水量"],
    quiz:["哪组实验最能区分“复制旧画面”和“模拟水流”？",["关掉水龙头再回访","立即回头","持续注水并隔一段时间再回访"],2,"持续注水让状态随时间变化，给两种策略制造了可检查的差异。"],
    build(p){
      const frames=seq(p.wait+1,i=>{
        const ref=Math.min(200,40+p.rate*i),shown=p.type?ref:40;
        return {ref,shown,note:[i===p.wait?"回到房间":"离开 "+i+" 秒","参考水量 "+ref+" mL，右侧给出 "+shown+" mL。"+(ref===shown?"这一刻两种读数相同。":"复用旧画面少了 "+(ref-shown)+" mL。")]};
      });
      return withFrames(frames,(c,f)=>{
        [f.ref,f.shown].forEach((v,i)=>{
          const x=i?512:208;
          label(c,i?p.type?"按状态推进":"复用旧画面":"参考水量",x,66,navy,20,650);
          rect(c,x-83,100,166,226,"#ffffff",14,"#91b1dc");
          const h=v*1.04;
          rect(c,x-75,318-h,150,h,i&&f.ref!==v?"#80bbec":"#48a8e1",7);
          for(let j=0;j<=4;j++)line(c,[[x-74,318-j*52],[x-58,318-j*52]],"#5b7fb3",2);
          label(c,v+" mL",x,370,blue,24,650);
        });
      },{duration:560});
    }
  });
})();
