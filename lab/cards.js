"use strict";
// The two captions accompany the two pictures on the front of each card.
const captions=[
  ["给定宽度、坡度和水位","同一套规则画出一座岛"],
  ["从编号 17 开始取三个数","用同样的条件重来，数列重现"],
  ["先给少量位置随机高度","把邻近的值平滑混合成山坡"],
  ["两端高 2 格和 6 格","按直线估算，中点高 4 格"],
  ["每格存一个高度，颜色越亮越高","竖起同一排格子，看地面起伏"],
  ["把房间一分为二","左右两块各自再切一次"],
  ["中心格有五个深色邻居","按“至少五个就变深”更新中心格"],
  ["沿浅色地面能走到两片区域","中间打通后，两片合成一片"],
  ["每个位置都能选水、岸、草","左格定为水，右格只剩水和岸"],
  ["四个选项机会均等，猜中率 1/4","只剩一个选择，结果确定"],
  ["约定相邻格的颜色要交替","第一格定蓝，限制一路传下去"],
  ["椅子挡住抽屉前的空间","椅子移开，抽屉能拉到底"],
  ["橙点离树太近，落在圈内","圈外的候选位置满足最小间距"],
  ["把一个芽画成两根枝条","所有新芽同时分枝，再长一层"],
  ["小林看见钥匙在左边","钥匙被悄悄移走，小林还会去左边找"],
  ["角色停在原地等待消息","收到消息，切换到行走状态"],
  ["蓝色扇区朝右，星星在画外","镜头转向右上，星星进入画面"],
  ["已知手要碰到的橙色目标","调整肩和肘，让手刚好碰到它"],
  ["一种振动逐渐减弱","叠加更快的振动，波形变了"],
  ["先看离起点一步的四个位置","再看两步能到的整圈位置"],
  ["上一格是草，下格有 3/4 机会仍是草","上一格是水，下格有 2/4 机会变草"],
  ["看到杯子半满，执行倒水动作","根据动作预测下一刻的水位"],
  ["同样生成 12 张图，路线长度集中","换种规则，路线长短分布更广"],
  ["从起点沿左侧分支往下走","沿这条路走到底，右侧还未探索"],
  ["左侧走进死路，标出上个岔口","退回岔口，改走另一条路"],
  ["三种事件等权，各占三分之一","把电话权重加倍，它占一半"],
  ["一轮有三种事件，先抽出电话","袋里只剩晚餐和广播"],
  ["共用数列，装饰先拿走第二个数","各取各的，地图保留第二个数"]
];
function cardPicture(i,after=false){
  const {box,circle,line,txt,group,concat}=drawings;
  const on=after,pale="#dce7f7",sea="#80c6ed",leaf="#46ae86",gold="#f8bb53",dark="#476289";
  const text=(x,y,t,c=navy)=>txt(x,y,t,14,c);
  const tag=(x,y,w,t,fill,fg=navy)=>box(x,y,w,27,fill,7)+text(x+w/2,y+18,t,fg);
  const dots=(a)=>a.map(([x,y,r,c])=>circle(x,y,r,c)).join("");
  const trail=(arr,col=blue,w=3)=>`<polyline points="${arr.map(p=>p.join(",")).join(" ")}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const tile=(j,k,c)=>box(58+26*j,12+24*k,24,22,c,4);
  const hill=[2,5,8,4,1,3],H=j=>{const k=Math.floor(j/5),t=j/5-k;return lerp(hill[k],hill[k+1]??3,t*t*(3-2*t));};
  const knot=(x,y,c)=>circle(x,y,7,c,"white",2);
  function scene(){
    switch(i){
      case 0:return on?box(20,67,200,12,sea,6)+concat(25,j=>box(33+7*j,68-H(j)*7,7,H(j)*7,H(j)>4?leaf:"#95cd81",2))+circle(188,22,11,gold):
        ["宽度","坡度","水位"].map((a,j)=>group(0,j*26,text(52,24,a)+line(84,20,197,20,pale,6)+line(84,20,112+j*31,20,blue,6)+knot(112+j*31,20,blue))).join("");
      case 1:return concat(on?2:1,j=>group(0,(on?12+j*40:32),tag(15,0,47,"17",dark,"white")+text(80,18,"→")+[3,8,5].map((v,k)=>tag(97+k*43,0,35,v,j?"#c6eddb":pale)).join("")));
      case 2:return line(18,80,222,80,dark)+concat(26,j=>on||j%5===0?box(19+j*7.8,80-H(j)*8,7,H(j)*8,j%5?leaf:blue,2):"");
      case 3:return (on?line(39,71,199,23,blue,3):"")+knot(39,71,dark)+knot(199,23,dark)+text(39,55,2)+text(199,47,6)+knot(119,47,on?mint:pale)+text(119,30,on?4:"?");
      case 4:return [2,4,6,5,2,1].map((v,j)=>{const h=on?v*11:28;return box(31+j*30,78-h-(on?0:16),28,h,`hsl(215 64% ${24+v*10}%)`,3)+text(45+j*30,on?73:53,v,v>3?navy:"white");}).join("");
      case 5:return box(31,9,88,76,"#88b4fa",5)+box(122,9,87,76,"#91d9bd",5)+(on?box(31,39,88,46,gold,4,"white")+box(122,56,87,29,"#b3b4f7",4,"white"):"");
      case 6:return concat(9,k=>box(81+k%3*27,7+Math.floor(k/3)*27,24,24,[0,1,2,3,7].includes(k)||on&&k===4?dark:pale,4))+
        box(106,32,28,28,"none",5,amber)+text(120,51,on?"✓":"?",on?"white":navy);
      case 7:return concat(15,j=>tile(j%5,Math.floor(j/5),j%5===2&&(!on||j!==7)?dark:j%5<2||on?"#a8dfc4":"#adc6fe"))+text(82,53,"1")+text(159,53,on?"1":"2");
      case 8:case 9:case 10:{
        const set=[sea,gold,leaf,"#978beb"],num=i===9?1:3;
        return concat(num,j=>{
          const a=i===9?(on?[0]:[0,1,2,3]):i===8?(on?(j===0?[0]:j===1?[0,1]:[0,1,2]):[0,1,2]):on?[j%2]:[0,1];
          return group(num===1?120:48+72*j,47,box(-32,-31,64,62,"white",8,"#cedced")+
            a.map((id,k)=>circle(a.length===1?0:a.length===4?(k%2?13:-13):20*(k-(a.length-1)/2),a.length===4?(k<2?-13:13):0,a.length===1?16:9,set[id])).join(""));
        });
      }
      case 11:return box(33,8,94,26,dark,4)+box(45,34,70,43,on?"#c3ebd6":"#ffdece",4)+box(50,34,60,on?37:9,"#deb077",3)+line(70,on?65:39,90,on?65:39,"white",3)+group(on?176:80,60,box(-17,-13,34,30,"#9e643f",6)+box(-16,-11,32,20,gold,4))+text(176,30,on?"可拉开":"被挡住",on?mint:coral);
      case 12:return circle(85,47,37,"#d8f2df",mint,1.5)+dots([[85,47,8,mint],[on?154:107,32,7,amber],[191,68,8,mint]])+line(85,47,85,10,mint,1.5);
      case 13:return line(120,85,120,54,dark,5)+concat(2,k=>{const x=k?152:88;return line(120,54,x,29,mint,4)+(on?[-1,1].map(a=>line(x,29,x+a*19,10,leaf,3)+circle(x+a*19,10,4,mint)).join(""):circle(x,29,5,leaf));});
      case 14:return text(34,29,"实际")+text(34,72,"记忆")+concat(2,j=>concat(2,k=>tag(66+k*73,10+j*43,64,(on&&!j?1:0)===k?"钥匙":"空",(on&&!j?1:0)===k?gold:pale)));
      case 15:return tag(18,33,66,"等待",on?pale:blue,on?navy:"white")+text(120,51,"→")+text(120,26,"消息",slate)+tag(156,33,66,"行走",on?blue:pale,on?"white":navy);
      case 16:return `<path d="M49 71 186 48 186 91Z" transform="rotate(${on?-21:0} 49 71)" fill="#bad9fc" stroke="#6099de"/>`+knot(49,71,dark)+txt(151,32,"★",25,amber);
      case 17:{
        const j=on?[109,24]:[112,27],end=on?[172,39]:[175,12];
        return circle(172,39,12,gold)+trail([[60,76],j,end],dark,8)+knot(60,76,blue)+knot(...j,blue)+knot(...end,mint);
      }
      case 18:return line(12,47,227,47,pale)+trail(seq(211,j=>[15+j,47+Math.exp(-j/135)*(29*Math.sin(j/9)+(on?13*Math.sin(j/3):0))]),blue,2.6);
      case 19:return concat(25,k=>{const j=k%5,l=Math.floor(k/5),r=Math.abs(j-2)+Math.abs(l-2);return circle(120+(j-2)*22,47+(l-2)*17,7,r>(on?2:1)?pale:[navy,blue,leaf][r]);});
      case 20:return tag(16,33,48,on?"水":"草",on?sea:"#a5dfaf")+text(85,51,"→")+concat(4,k=>tag(102+31*k,33,28,k<(on?2:3)?"草":"水",k<(on?2:3)?"#a5dfaf":sea));
      case 21:return concat(on?2:1,j=>group(56+j*125,15,box(-19,j?10:31,38,j?52:31,sea,4)+trail([[-21,0],[-21,64],[21,64],[21,0]],dark)))+text(118,51,"倒入 →")+(on?"":txt(185,56,"?",28,slate));
      case 22:return line(25,76,215,76,dark)+[0,0,1,9,2,0,0].map((a,k)=>{const v=on?[2,1,3,1,2,2,1][k]:a;return box(32+k*26,75-v*7,20,v*7,blue,3);}).join("")+txt(33,90,"短",11)+txt(204,90,"长",11);
      case 23:case 24:{
        const points=[[120,12],[81,45],[47,79],[112,79],[165,45],[193,79]],edges=[[0,1],[1,2],[1,3],[0,4],[4,5]];
        const hit=i===23?(on?[0,1,2]:[0,1]):(on?[0,1,3]:[0,1,2]);
        return edges.map(([a,b])=>line(...points[a],...points[b],pale,4)).join("")+trail(hit.map(k=>points[k]))+points.map((p,k)=>knot(...p,hit.includes(k)?blue:pale)).join("")+(i===24?text(25,84,"×",coral)+circle(81,45,12,"none",amber,2):"");
      }
      case 25:case 26:{
        const a=i===25?(on?[0,0,1,2]:[0,1,2]):on?[1,2]:[0,1,2];
        return a.map((k,j)=>tag(18+j*206/a.length,32,206/a.length-4,["电话","晚餐","广播"][k],[sea,gold,"#a0dfb6"][k])).join("");
      }
      case 27:return text(35,31,"地图")+text(35,71,"装饰")+concat(3,j=>tag(66+j*52,12,43,[3,8,5][j],!on&&j===1?gold:pale))+concat(on?3:1,j=>tag(66+(on?j:1)*52,53,43,on?[1,7,4][j]:8,gold));
    }
  }
  return `<svg class="term-pic" viewBox="0 0 240 94" aria-hidden="true">${scene()}</svg>`;
}
