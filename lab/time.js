"use strict";
(() => {
  function face(c,x,y,color) {
    dot(c,x,y,33,color);
    dot(c,x,y-4,19,"#ffe1bd");
    dot(c,x-7,y-3,2.4,navy);dot(c,x+7,y-3,2.4,navy);
    line(c,[[x-4,y+5],[x,y+7],[x+4,y+5]],"#b77450",2);
    c.beginPath();c.arc(x,y-8,19,Math.PI,2*Math.PI);c.fillStyle="#485570";c.fill();
    rect(c,x-14,y-14,12,8,"#485570",4);
  }
  define({
    id:"belief",chapter:3,name:"角色信念与转述",en:"Character Beliefs",aliases:"目击 记忆 钥匙 NPC",
    question:"钥匙明明在抽屉里，为什么有个角色还会让你去桌上找？",
    fields:[choice("saw","谁看见钥匙被移动",["只有小林","只有小夏","两个人"],0,"亲眼见到新位置的人会立即更新自己的记录。"),
      choice("talk","之后发生什么",["各自离开","小林告诉小夏","小夏告诉小林"],0,"这里假定听者相信最后听到的消息，即使消息已经过时。"),
      choice("where","钥匙移到哪里",["抽屉","书架"],0,"开场两人都亲眼看见钥匙在桌上。")],
    hint:"让小夏把旧消息告诉小林。即使小林亲眼看到了新位置，盲信最后一条消息会怎样？",
    theory:[["同一件事可以有三份记录","游戏保存钥匙的实际位置。小林和小夏各自再记一份位置和消息来源。角色说出的话取决于自己掌握的线索，玩家可以追查一次误会是怎么发生的。"],
      ["为什么还要记消息来源？","本例让新消息覆盖旧消息，可能让亲眼见过的人也被误导。更细的模型还可以比较事件时间、目击与转述的可靠性，再决定采纳哪条记录。"]],
    code:["世界位置、小林记录、小夏记录 = 桌面","世界位置 = 新位置","给每个目击者更新位置，标记来源为亲见","若有人转述，复制说话人的记录给听者","用各自的记录回答玩家"],
    quiz:["小夏没看到移动，也没收到消息。要生成她的回答，应读取哪一项？",["世界中的最新位置","小夏上一次获得的记录","小林的记录"],1,"角色根据自己的见闻作答，才会出现有来由的误解。"],
    build(p){
      const dest=p.where?"书架":"抽屉",names=["小林","小夏"];
      const memory=[["桌面","亲眼看见"],["桌面","亲眼看见"]],frames=[];
      function save(where,head,text){frames.push({where,memory:memory.slice(),note:[head,text]});}
      save("桌面","共同目击","两人都看到了桌上的钥匙，个人记录和实际位置相同。");
      for(let i=0;i<2;i++)if(p.saw===2||p.saw===i)memory[i]=[dest,"目击移动"];
      save(dest,"移动钥匙","钥匙移入"+dest+"。只有目击者的记录跟着变化，其他人保留旧见闻。");
      if(p.talk){
        const from=p.talk-1,to=1-from;
        memory[to]=[memory[from][0],names[from]+"转述"];
        save(dest,"转述消息",names[to]+"采纳了"+names[from]+"的说法。世界中的钥匙仍在"+dest+"。");
      }
      save(dest,"分别问路","小林说去"+memory[0][0]+"找，小夏说去"+memory[1][0]+"找。实际位置是"+dest+"。");
      return withFrames(frames,(c,f)=>{
        rect(c,206,34,308,111,"#fff",18,"#ccdbef");
        label(c,"实际位置",360,63,slate,17);keyShape(c,309,105,1.4);label(c,f.where,376,104,navy,25,700);
        f.memory.forEach(([where,source],i)=>{
          const x=201+i*318,match=where===f.where;
          line(c,[[360,146],[360,172],[x,172],[x,216]],"#9bb3d8",3,true);
          rect(c,x-135,212,270,183,"#fff",17,"#ccdbef");
          face(c,x-77,263,i?"#ffd6af":"#b4dcff");
          label(c,names[i],x+10,251,navy,21,650);label(c,source,x+15,283,slate,16);
          tag(c,"去"+where+"找",x,342,match?mint:coral,match?"#e1f6ee":"#fff0e5",214);
        });
      });
    }
  });
  define({
    id:"director",chapter:3,name:"事件节奏导演",en:"Pacing Director",aliases:"状态机 导演 强度 曲线",
    question:"游戏怎么决定下一次紧张事件何时发生，给玩家留出喘息的时间？",
    fields:[seedField(72),range("peak","峰值门槛",40,90,65,"本例用事件累积的分值模拟紧张程度，达到门槛就进入峰值。"," 分"),
      range("rest","休息时长",1,6,3,"从强度回落到 25 分以下开始计算。"," 拍")],
    hint:"只延长休息时长，再看曲线上相邻的两个波峰相距多远。",
    theory:[["用状态机安排节奏","状态机把过程分成几个阶段，每个阶段规定能做什么、何时交给下一阶段。本例有积累、峰值、回落和休息四个阶段。蓝点表示安排新事件，回落期让已有压力自然消退。"],
      ["分数从哪里来？","本例用随机增量构造示意分数，峰值保持一拍，回落时每拍减 16。调研里的导演系统会参考角色遭遇等可观测信号。真实情绪需要通过玩家反馈验证。"]],
    code:["每一拍读取当前阶段","    积累时加入事件，分数达到门槛就进入峰值","    保持峰值一拍，然后回落","    每拍减 16 分，低于 25 时进入休息","    数完休息拍数，重新积累"],
    quiz:["把休息从 2 拍延长到 6 拍，最直接影响什么？",["第一个事件的强度","回落后到下一轮积累的时间","地图大小"],1,"休息计时结束后才会安排下一轮事件。"],
    build(p){
      const r=random(p.seed),history=[],phases=["积累","峰值","回落","休息"],colors=[blue,amber,"#9571cb",mint];
      let state=0,score=5,left=0;
      const frames=seq(32,i=>{
        const phase=state;
        if(!state){score=Math.min(100,score+12+Math.floor(r()*20));if(score>=p.peak)state=1;}
        else if(state===1)state=2;
        else if(state===2){score=Math.max(0,score-16);if(score<25){state=3;left=p.rest;}}
        else {score=Math.max(0,score-5);if(!--left)state=0;}
        history.push({phase,score});
        return {history:history.slice(),note:["第 "+(i+1)+" 拍 · "+phases[phase],"当前强度 "+score+" 分。"+["加入新事件，累积压力。","短暂保持峰值。","停止添加事件，让强度回落。","角色获得休息时间。"][phase]]};
      });
      return withFrames(frames,(c,f)=>{
        const x=i=>65+i*19,y=v=>326-v*2.4;
        for(let i=0;i<=100;i+=25){line(c,[[55,y(i)],[664,y(i)]],"#cfdef4",1);label(c,i,33,y(i),slate,15);}
        line(c,[[55,y(p.peak)],[664,y(p.peak)]],amber,2,true);label(c,"门槛 "+p.peak,598,y(p.peak)-16,"#ad6515",16);
        const points=f.history.map((v,i)=>[x(i),y(v.score)]);
        if(points.length>1)line(c,points,"#617fae",3);
        f.history.forEach(({phase},i)=>{dot(c,...points[i],5.7,colors[phase],"white");rect(c,x(i)-8,341,16,8,colors[phase],2);});
        phases.forEach((name,i)=>{dot(c,145+123*i,392,7,colors[i]);label(c,name,181+123*i,392,slate,17);});
        label(c,"模拟强度",55,46,navy,19,600,"left");label(c,"第 "+f.history.length+" 拍",653,46,slate,17,550,"right");
      },{duration:490});
    }
  });
  define({
    id:"turn",chapter:4,name:"回头时的房间",en:"View & Continuity",aliases:"镜头 视锥 镜子 变化盲视 连续性 替换",
    question:"玩家一转身就换掉家具，怎样避开视线，又让他回来时还能找到钥匙？",
    fields:[range("angle","最大转身角度",15,180,125,"蓝色扇形的开角固定为 80°，它随视线方向转动。","°"),
      choice("mirror","镜中能看到柜子吗",["看不到","始终能看到"],0,"用一个可见性开关模拟额外的反射视线。"),
      choice("save","保存哪些信息",["保留钥匙位置","只重建初始陈设"],0,"玩家刚把钥匙从桌面放进柜子，重建时可选择是否保留这个变化。")],
    hint:"播放到一半，打开镜中视线。柜子已在扇形外，为什么仍要延后替换？",
    theory:[["什么时候可以换？","蓝色扇形是相机可能直接看到的方向。柜子从玩家位置看占一段角度，要等整个柜子离开视野才允许替换。本例额外用开关表示镜中是否持续能看到它。"],
      ["什么要继续存在？","柜子的木色可以换。玩家已经把钥匙放进柜子，这次操作需要单独保存。只用种子重建初始房间，钥匙会回到桌面。现实项目还会检查声音、阴影、交互和通路。"]],
    code:["记录钥匙已移入柜子","逐帧转动视野，检查柜子角度范围","若柜子整体离开直接视野，且镜中也不可见","    切换一次柜子外观","    按保存策略恢复钥匙所在的位置","转回原方向，核对钥匙"],
    quiz:["柜子已经离开直接视野，哪项仍可能让玩家看到替换瞬间？",["镜面正在反射柜子","随机种子固定","柜子有两层抽屉"],0,"直接视野只覆盖一条观察途径，反射也可能把变化带进画面。"],
    build(p){
      let changed=false;
      const frames=seq(25,i=>{
        const angle=p.angle*(1-Math.abs(i-12)/12);
        const direct=angle<=40+Math.atan2(55,108)*180/Math.PI;
        if(!direct&&!p.mirror)changed=true;
        const lost=changed&&p.save===1;
        const note=i===0?["存入钥匙","玩家把钥匙放入上方的木柜。蓝色扇形表示当前视野。"]:
          i===24?["回头核对",(changed?"柜子换成了绿色。":"柜子保持原样。")+(lost?"操作记录丢失，钥匙回到了桌面。":"钥匙仍在柜内。")]:
          [i<12?"转开视线":i===12?"转身最远处":"转回原处",direct?"玩家还能直接看到柜子，当前保持外观。":p.mirror?"镜中还能看见柜子，暂时保持原样。":"柜子完全移到视线外，已切换外观。"+(lost?"钥匙回到初始位置。":"保留了钥匙的位置。")];
        return {angle,direct,changed,lost,note};
      });
      return withFrames(frames,(c,f,i,t)=>{
        const angle=lerp(f.angle,frames[i+1]?.angle??f.angle,t)*Math.PI/180-Math.PI/2;
        rect(c,44,39,426,360,"#fffaf1",12,"#9facc3");
        c.save();c.clip();c.beginPath();c.moveTo(257,255);c.arc(257,255,430,angle-.698,angle+.698);c.closePath();c.fillStyle="#4186ff38";c.fill();
        line(c,[[257,255],[257+Math.cos(angle)*210,255+Math.sin(angle)*210]],"#729cf4",2,true);c.restore();
        const color=f.changed?"#459e81":"#be895e";
        rect(c,202,81,110,66,color,7);rect(c,206,87,102,24,"#ffffff33",4);
        if(!f.lost)keyShape(c,257,119,1.1,"#fff3b2");
        label(c,"柜子",257,63,navy,16);rect(c,85,227,79,102,"#e4b682",9);
        label(c,"桌子",125,250,navy,16);if(f.lost)keyShape(c,125,291,1.2,"#764117");
        dot(c,257,255,13,blue,"white",3);dot(c,257+Math.cos(angle)*21,255+Math.sin(angle)*21,5,blue);
        if(p.mirror){rect(c,417,112,17,121,"#9cdfff",7,"#5083d0");line(c,[[257,255],[425,181],[312,115]],"#8774d4",2.5,true);}
        [["转身角度",Math.round(f.angle)+"°"],["直接视线",f.direct?"可见":"已移出"],["柜子外观",f.changed?"已替换":"原样"],["钥匙位置",f.lost?"桌上":"柜中"]].forEach(([name,val],j)=>{
          label(c,name,570,82+j*79,slate,16);label(c,val,570,113+j*79,j===3&&f.lost?coral:navy,22,650);
        });
      },{duration:390,interpolate:true,preview:12});
    }
  });
})();
