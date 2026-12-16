"use strict";
// Small native SVG elements are shared by the chapter illustrations and term cards.
const drawings=(()=>{
  const concat=(n,f)=>seq(n,f).join("");
  const box=(x,y,w,h,fill,r=0,stroke="none")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
  const circle=(x,y,r,fill,stroke="none",sw=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  const line=(x1,y1,x2,y2,color,width=2)=>`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
  const txt=(x,y,text,size=18,color=navy,weight=600)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-weight="${weight}" font-size="${size}">${text}</text>`;
  const group=(x,y,content,scale=1)=>`<g transform="translate(${x} ${y}) scale(${scale})">${content}</g>`;
  const cloud=(x,y,k)=>group(x,y,box(0,0,92,20,"#fff",10)+circle(28,0,16,"white")+circle(55,-6,23,"white"),k);
  const plant=(x,y,scale=1,bloom=false,bluePot=bloom)=>group(x,y,`<path d="M0 2Q-2 -28 14 -65M0 2Q-2 -25 -20 -44M0 2V-59" stroke="#37816d" stroke-width="3" fill="none"/>
    <path d="M-7 -29Q-37-31 -35-60Q-8-58 -7-29 M3-14Q7-46 33-43Q34-21 3-14 M4-42Q-12-53 7-81Q24-61 4-42" fill="#489a78"/>
    ${bloom?concat(3,j=>group([-19,0,17][j],[-53,-71,-58][j],concat(6,k=>circle(Math.cos(k*Math.PI/3)*8,Math.sin(k*Math.PI/3)*8,7,["#e76b69","#ff9aa6","#fb706d"][j]))+circle(0,0,5,"#ffcf62"))):""}
    <path d="M-21-5H21L15 24H-15Z" fill="${bluePot?"#4283bf":"#cf8055"}"/>${box(-24,-9,48,9,bluePot?"#82b3d7":"#e6a073",3)}`,scale);
  function facade(s){
    const w=s.cols*63+22,x=300-w/2;
    const windows=concat(3,j=>concat(s.cols,i=>{
      const door=j===2&&i===Math.floor(s.cols/2);
      const panes=box(0,0,35,43,"#365878",2)+box(3,3,29,37,(i+j)%3?"#87bfd6":"#ffdb8c")+line(17,1,17,40,"#fff1d9",3)+line(0,17,34,17,"#fff1d9",3)+box(-5,41,45,5,"#d18a57",2);
      return group(x+25+63*i,102+73*j,door?box(-4,-3,44,68,"#ffeed0",3)+box(0,0,36,62,"#356872",3)+box(6,6,24,23,"#9bcecd",2)+circle(29,41,3,"#ffd274"):panes);
    }));
    return box(0,0,600,380,"#dcefff")+circle(491,58,26,"#ffe5a0")+cloud(41,67,.83)+cloud(407,98,.65)+
      concat(14,i=>box(i*49-35,155+(i*37%83),71,180,["#bed4e8","#cfe2f0","#c4dbea"][i%3],5))+
      box(0,305,600,75,"#a6c9ae")+box(0,323,600,57,"#cedae5")+box(0,330,600,7,"#b7c8da")+
      group(0,0,box(x+9,87,w,228,"#36557322",6)+box(x,82,w,228,"#f4bb80")+box(x,82,w,15,"#e6a76e")+
      (s.step?concat(3,j=>box(x,84+j*73,w,6,"#ffe4b6")+line(x+w+15,85+j*73,x+w+15,155+j*73,"#6185a7",2)+txt(x+w+35,128+j*73,(3-j)+"F",16,"#355171")):"")+
      (s.step===2?windows:concat(s.cols-1,i=>`<path d="M${x+74+63*i} 84v225" stroke="white" stroke-dasharray="5 5" stroke-width="2"/>`))+
      (s.step===2?`<path d="M${x-12} 85 l22 -41 h${w-20} l22 41Z" fill="#466283"/>`+box(x-13,81,w+26,8,"#2d496d",2)+box(x+w*.75,33,18,29,"#435679")+plant(x+16,289,.78)+plant(x+w-18,289,.78):""))+
      box(212,341,176,30,"white",15)+txt(300,362,s.step===0?s.cols+" 列墙面":s.step===1?"3 层 × "+s.cols+" 列":(s.cols*3-1)+" 扇窗 · 1 扇门",16);
  }
  const moments=[
    ["14:00","访客送花","#ffecd6"],["14:05","花放进厨房","#e0f2e8"],["14:10","镜中见花","#deebfc"]
  ];
  function beat(index){
    const door=box(26,31,98,160,"#a97149",5)+box(34,39,82,152,"#d89460")+box(44,48,61,51,"#f7c896",2)+circle(102,128,5,"#fddd88")+
      `<path d="M-5 150Q31 131 52 136L43 159L-5 171Z" fill="#597ecd"/>`+plant(72,132,.82,true);
    const kitchen=box(13,57,124,55,"#bbdfd2",4)+concat(5,i=>line(17+i*29,56,17+i*29,112,"#eaf8f1"))+box(5,131,140,12,"#a57852",4)+box(13,143,124,50,"#659f94",2)+line(75,143,75,192,"#528c84")+plant(78,109,.92,true);
    const mirror=box(14,22,122,164,"#5777a2",49)+box(22,30,106,148,"#b7d9f2",42)+plant(73,138,.95,true)+line(57,112,91,54,"#ffffff88",8)+line(84,102,104,68,"#ffffff88",4);
    return [door,kitchen,mirror][index];
  }
  function narrative(s) {
    const order=[[0,1,2],[2,0,1],[2,1,0]][s.step];
    return box(0,0,600,380,"#edf3fc")+txt(300,39,["顺叙","先展示结果","最后揭开来历"][s.step],20)+order.map((id,k)=>{
      const [time,title,tint]=moments[id],shown=k<s.reveal;
      return group(27+186*k,67,box(0,4,174,258,"#223d7110",15)+box(0,0,174,258,"white",15)+
        box(10,10,154,194,shown?tint:"#e2e8f6",10)+
        (shown?group(12,10,beat(id))+txt(87,232,title,20):txt(87,123,"?",57,"#8da3c6")+txt(87,232,"待揭开",18,slate))+
        (shown?box(43,-9,88,30,"#365783",15)+txt(87,12,time,17,"white"):"")+
        txt(87,288,"第 "+(k+1)+" 幕",17,slate));
    }).join("");
  }
  const changes=[["挂画",208,103,112,88],["台灯",437,201,80,117],["绿植",110,247,96,138],["时钟",348,76,77,77]];
  function room(s) {
    const b=s.flipped;
    const is=i=>s.target===i&&b;
    const wall=box(0,0,600,380,"#faeacb")+box(0,281,600,99,"#dca577")+box(0,272,600,13,"#fff6dd")+
      concat(12,i=>line(300+(i-6)*47,286,300+(i-6)*73,380,"#c98a5a"))+
      `<ellipse cx="302" cy="325" rx="180" ry="31" fill="#7eb6b5"/><ellipse cx="302" cy="325" rx="148" ry="22" stroke="#eaf3cc" stroke-width="4" fill="none"/>`+
      box(482,37,91,154,"#fffcf2",5)+box(489,45,77,138,"#9ad5ec")+cloud(505,87,.52)+line(527,45,527,182,"#fff",6)+line(490,118,566,118,"#fff",6)+box(474,182,107,11,"#b98a62",3);
    const objects=[
      box(152,59,112,88,"#ac7851",4)+box(159,66,98,74,"#fff3d6")+box(166,73,84,60,"#a4dfed")+circle(is(0)?185:229,88,10,"#ffbb43")+
      `<path d="M166 133V121L192 96 209 116 225 106 250 127V133Z" fill="#3f9989"/>`,
      line(437,218,437,259,"#91624e",7)+box(413,253,48,9,"#ad7755",4)+`<path d="M415 159H459L477 211H397Z" fill="${is(1)?"#6284cc":"#f4ac46"}"/>`,
      plant(110,277,1.13,is(2),false),circle(348,76,36,"#456474")+circle(348,76,30,"#fff8e4")+line(348,76,348,55,navy,3)+line(348,76,is(3)?331:365,84,navy,3)
    ];
    const furniture=box(397,261,131,12,"#85553e",4)+box(406,273,113,34,"#ba7651",3)+box(409,306,8,18,"#85553e")+box(507,306,8,18,"#85553e")+circle(462,290,4,"#fff2bd")+
      box(183,280,12,40,"#85553e")+box(360,280,12,40,"#85553e")+box(176,178,203,114,"#5384a5",30)+box(165,248,224,52,"#3d6e8e",17)+
      box(187,234,175,31,"#8fbad4",12)+box(155,220,39,72,"#6ca1c6",15)+box(360,220,39,72,"#6ca1c6",15)+group(212,209,`<rect transform="rotate(-12 16 18)" width="35" height="33" rx="6" fill="#ffe492"/>`);
    return wall+furniture+objects.join("")+changes.map(([name,x,y,w,h],j)=>{
      const reveal=(s.step===2||s.found)&&s.target===j;
      const hit=s.guess===j&&s.step===1;
      return `<g data-object="${j}" class="room-object"><rect x="${x-w/2-4}" y="${y-h/2-4}" width="${w+8}" height="${h+8}" rx="12" fill="transparent" stroke="${reveal?mint:hit?coral:"transparent"}" stroke-width="4" stroke-dasharray="${reveal?"none":"7 4"}"/><title>${name}</title></g>`;
    }).join("")+box(17,14,83,35,"white",16)+txt(58,38,b?"画面 B":"画面 A",17);
  }
  const cast=["小夏","阿远","小林","果果"];
  function letter(s) {
    const a=cast[s.round%4],b=s.step? a:cast[(s.round+2)%4];
    return box(0,0,600,380,"#deeafb")+group(87,56,`<path d="M-16 98 213 -51 441 98V290H-16Z" fill="#7da5d5" stroke="#6895cd" stroke-width="2"/>`+
      box(0,0,426,273,"#fffdf8",8)+concat(5,i=>line(28,67+40*i,398,67+40*i,"#e9e1d0",1.5))+
      box(333,13,65,50,"#d5f0da",3,"#89baa1")+plant(366,46,.36,true)+
      txt(72,52,"来信",20,"#9f765a")+
      box(30,80,64,33,"#e4edff",7)+txt(62,104,a,21,blue)+txt(206,104,"把花放在了窗前。",21)+
      box(30,122,64,33,s.step?"#e4edff":"#ffdfcc",7)+txt(62,145,b,21,s.step?blue:coral)+txt(206,145,"还留下了一张卡片。",21)+
      `<path d="M-16 158 213 248 441 158V290H-16Z" fill="#a9caf0"/><path d="M-16 290 213 177 441 290Z" fill="#c5dcf6" stroke="#94bae7"/>`+
      circle(213,232,26,"#ef9166")+txt(213,239,"花",20,"white")+
      txt(211,315,s.step===2?"信已封好 · 临时名字已释放":s.step?"临时保存名字 · "+a:"两个位置各抽一次",17,slate));
  }
  return {box,circle,line,txt,group,concat,facade,narrative,room,changes,letter,cast};
})();
