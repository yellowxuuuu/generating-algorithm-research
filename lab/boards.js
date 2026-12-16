"use strict";
const boards=(()=>{
  const {box,circle,line,txt,group,concat}=drawings;
  const trail=(points,width=4,color=blue)=>`<polyline points="${points.map(p=>p.join(",")).join(" ")}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="6 9" class="flow"/>`;
  const person=(x,y)=>group(x,y,circle(0,0,15,blue,"white",3)+circle(-4,-2,2,"white")+circle(4,-2,2,"white"));
  const crate=(x,y)=>group(x,y,box(-20,-17,40,40,"#9d5725",5)+box(-20,-21,40,39,"#f6af4e",4,"#bd7833")+box(-14,-15,28,27,"#da8838",3)+line(-12,-12,11,10,"#ffd37c",5)+line(-12,10,11,-12,"#ffd37c",5));
  // Work backwards from the target. Each pull has a legal inverse push.
  const pulls=[[5,2],[4,2],[3,2],[3,3]];
  const positions=[
    [[5,2],[4,2]],[[4,2],[3,2]],[[3,2],[2,2]],
    [[3,2],[2,3]],[[3,2],[3,3]],[[3,3],[3,4]]
  ];
  const blocked=[0,1,5,6,7,13,14,26,27,28,33,34,35,36,40,41];
  function puzzle(s){
    const [chest,player]=positions[s.frame],pos=([x,y])=>[x*51+147,y*51+61];
    const board=concat(42,k=>{
      const [x,y]=pos([k%7,Math.floor(k/7)]);
      return blocked.includes(k)?box(x-24,y-22,49,50,"#516e92",5)+box(x-24,y-28,49,47,"#7997ba",5):box(x-24,y-24,49,49,"#fbf4dd",5);
    });
    const [gx,gy]=pos(pulls[0]);
    const path=pulls.slice(0,s.frame===5?4:Math.min(3,s.frame+1)).map(pos);
    return box(0,0,600,380,"#e5effb")+box(108,19,384,339,"#b1c7e2",18)+board+
      circle(gx,gy,23,"#9adcb0",mint,3)+txt(gx,gy+7,"✓",23,mint)+
      (path.length>1?trail(s.step===2?path.reverse():path,4,"#de8e2d"):"")+
      crate(...pos(chest))+(s.frame===0?circle(gx,gy,13,mint,"white",2)+txt(gx,gy+6,"✓",18,"white"):"")+person(...pos(player))+
      group(55,135,person(0,0)+txt(0,39,"玩家",18)+crate(0,108)+txt(0,156,"木箱",18))+
      group(545,135,circle(0,0,20,"#9adcb0",mint,3)+txt(0,7,"✓",23,mint)+txt(0,39,"终点",18)+txt(0,109,Math.abs(chest[0]-5)+Math.abs(chest[1]-2),30,blue)+txt(0,141,"剩余推数",17,slate));
  }
  function score(s){
    const door=s.step===0?-1:s.hole;
    const path=route(11,7,33,43,k=>k%11===5&&Math.floor(k/11)!==door);
    return {path,score:path.length?10+(s.step===2?path.length-1:0):0};
  }
  function reward(s) {
    const {path,score:value}=score(s),pos=k=>[70+(k%11)*46,46+Math.floor(k/11)*43];
    return box(0,0,600,380,"#e6f2ff")+concat(77,k=>{
      const [x,y]=pos(k),wall=k%11===5&&(s.step===0||s.hole!==Math.floor(k/11));
      return box(x-22,y-20,44,41,wall?"#38547c":"#fff",5)+(wall?box(x-19,y-18,38,29,"#637da5",3):"");
    })+(path.length?trail(path.map(pos),5,"#2fa987"):"")+person(...pos(33))+circle(...pos(43),16,"#fac65e")+txt(530,182,"★",23,"#bc6722")+
      txt(170,355,path.length?"最短路 "+(path.length-1)+" 步":"两端隔开",19,navy)+txt(423,355,"得分 "+value,20,blue)+
      concat(7,i=>`<rect data-gap="${i}" class="gap-tile" x="278" y="${26+i*43}" width="44" height="41" fill="transparent" rx="4"><title>在第 ${i+1} 行开口</title></rect>`);
  }
  // Four combinations of two descriptors. Scores count coins on reachable floor tiles.
  const archive=seq(12,j=>{
    const bucket=j%4,variant=Math.floor(j/4),detour=bucket%2,wet=bucket>=2;
    const rocks=[1,2,39,5,28,35];
    const barriers=seq(5,y=>y*9+4).filter((_,i)=>i!==(detour?1:2));
    const walls=new Set([...barriers,rocks[variant],rocks[variant+3]]);
    const water=wet?[6,7,8]:[];
    const blocked=k=>walls.has(k)||water.includes(k);
    const path=route(9,5,18,26,blocked);
    const r=random(821+j);
    const free=shuffle(seq(45).filter(k=>!blocked(k)&&![18,26].includes(k)),r);
    const coins=free.slice(0,[[2,3,1,2],[4,2,3,5],[3,6,4,3]][variant][bucket]);
    const points=coins.filter(k=>route(9,5,18,k,blocked).length).length;
    return {walls,path,water,coins,bucket,points,j};
  });
  function best(limit=12) {
    const groups=Array(4).fill(null);
    for(const m of archive.slice(0,limit)){
      if(!groups[m.bucket]||groups[m.bucket].points<m.points)groups[m.bucket]=m;
    }
    return groups;
  }
  function miniMap(m,x,y,selected,scale=1){
    return group(x,y,box(-6,-5,192,110,"white",8,selected?blue:"#d4e1f1")+
      concat(45,k=>box(20*(k%9),20*Math.floor(k/9),19,19,m.walls.has(k)?"#526889":m.water.includes(k)?"#71c8eb":"#e5edfa",3))+
      trail(m.path.map(k=>[10+k%9*20,10+Math.floor(k/9)*20]),2.6,"#5fa88c")+
      circle(10,50,6,blue)+circle(170,50,6,mint)+m.coins.map(k=>circle(k%9*20+10,10+Math.floor(k/9)*20,6,"#ffcf54","#dd831b",2)).join(""),scale);
  }
  function collection(s){
    const groups=best(s.limit),population=archive.slice(0,s.limit);
    const winner=population.reduce((a,b)=>a.points>=b.points?a:b);
    if(!s.step)return box(0,0,600,380,"#eaf1fc")+txt(300,48,"只按能拿到的金币数排名",21)+miniMap(winner,116,85,true,2)+txt(300,344,"最高分 · "+winner.points+" 枚金币",21,blue);
    return box(0,0,600,380,"#eaf1fc")+txt(206,34,"直走 8 步",18)+txt(441,34,"绕路 10 步",18)+txt(55,118,"旱地",18)+txt(55,280,"有水",18)+
      groups.map((g,k)=>{
        const m=s.step===1?archive[k]:g,x=116+k%2*235,y=59+Math.floor(k/2)*164;
        return miniMap(m,x,y,s.bucket===k)+txt(x+90,y+131,m.points+" 枚金币",18,s.bucket===k?blue:slate)+
          `<rect x="${x-9}" y="${y-9}" width="198" height="141" class="map-option" data-bucket="${k}" fill="transparent" rx="10"/>`;
      }).join("");
  }
  function seams(s){
    const shared=s.step===2;
    const a=shared?2:s.step===1&&s.order?3:1;
    const b=shared?2:s.step===1&&!s.order?1:3;
    const lane=(left,k)=>{
      const x=left?44:302,y=72;
      return group(x,y,box(0,0,254,231,left?"#d0e9b5":"#f5e0a5",8)+
        concat(5,j=>concat(6,i=>box(i*42+2,j*46+2,40,43,(i+j)%2?"#ffffff1a":"#65813f10",3)))+
        concat(5,i=>i===k?"":box(left?236:0,46*i,18,45,"#6e8099",3))+
        concat(8,i=>{
          const c=(i*11+(left?7:9))%5,row=(i*7+(left?3:4))%5;
          const cx=23+c*41+(left?0:42),cy=row*46+22;
          return row===k?"":circle(cx+4,cy+5,12,"#38735728")+circle(cx,cy,12,left?"#4c9972":"#ca9844")+circle(cx-2,cy-3,8,left?"#76b661":"#efbd64");
        })+
        line(left?26:0,23+k*46,left?254:227,23+k*46,"#fff6d9",25)+
        trail([[left?26:0,23+k*46],[left?254:227,23+k*46]],4,a===b?mint:coral));
    };
    return box(0,0,600,380,"#eaf2fc")+txt(171,46,"西区",21)+txt(429,46,"东区",21)+lane(true,a)+lane(false,b)+person(70,95+a*46)+
      circle(529,95+b*46,14,amber,"white",3)+txt(300,346,a===b?"接通 · 门在第 "+(a+1)+" 行":"门错开了两行",20,a===b?mint:coral);
  }
  return {puzzle,positions,blocked,reward,score,collection,archive,best,seams};
})();
