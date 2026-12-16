"use strict";
// Classic scripts keep every experiment usable directly from file://.
const chapters = [
  ["地图与关卡","map"], ["对象与场景","box"], ["事件与叙事","story"],
  ["镜头与连续性","eye"], ["声音、动画与谜题","wave"],
  ["学习与世界模型","brain"], ["怎样比较生成器","chart"],
  ["开源实现导读","code"], ["抽样、重复与种子","dice"]
];
const icons = {
  flask:'M9 3h6M10 3v6L4 19q-1 2 2 2h12q3 0 2-2l-6-10V3M7 14h10',
  notebook:'M5 4a2 2 0 0 1 2-2h13v16H7a2 2 0 0 0 0 4h13M5 4v16m14-2v4M9 7h7m-7 4h4',
  book:'M12 6q-4-3-10-2v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3h.01',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10h.01',
  map:'M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2ZM9 3v15m6-12v15',
  box:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10',
  grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
  story:'M6 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm12 5a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 8v8m12-3q0 6-9 6',
  eye:'M2 12q10-16 20 0-10 16-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  wave:'M3 10v4m4-9v14m5-17v20m5-15v10m4-7v4',
  brain:'M12 5a3 3 0 0 0-6 0q-4 1-3 6-3 4 2 7a3.5 3.5 0 0 0 7 1V5a3 3 0 0 1 6 0q4 1 3 6 3 4-2 7a3.5 3.5 0 0 1-7 1M3 11q1-2 4-1m14 1q-1-2-4-1M12 15l-3-2m3-5 2-1',
  chart:'M3 3v18h18M8 16v-5m5 5V5m5 11V8',
  code:'M7 6l-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',
  dice:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM7.5 7.5h.1m8.9 0h.1m-4.6 4.5h.1m-4.6 4.5h.1m8.9 0h.1',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  right:'M9 6l6 6-6 6', down:'M6 9l6 6 6-6', openAll:'M7 8l5-5 5 5M7 16l5 5 5-5', fold:'M7 4l5 5 5-5M7 20l5-5 5 5',
  tick:'M5 12l4 4L19 6', done:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM7.5 12l3 3 6-6',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 1 7',
  sliders:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5', small:'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4',
  plus:'M5 12h14M12 5v14', minus:'M5 12h14',
  focus:'M12 2v4m0 12v4M2 12h4m12 0h4M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 12h.1',
  mouse:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0ZM12 6v4',
  play:'M7 4.5a1 1 0 0 1 1.5-.8l12 7.5a1 1 0 0 1 0 1.6l-12 7.5a1 1 0 0 1-1.5-.8Z',
  pause:'M6 4h3.5v16H6ZM14.5 4H18v16h-3.5Z',
  prev:'M5 5v14M19 5 9 12l10 7Z', next:'M19 5v14M5 5l10 7-10 7Z',
  bulb:'M9 18q0-2-2-4a7 7 0 1 1 10 0q-2 2-2 4ZM10 21h4',
  quiz:'M8 4H5v17h14V4h-3M9 2h6v4H9Zm0 11 2 2 4-5',
  menu:'M3 6h18M3 12h18M3 18h18', close:'M6 6l12 12M6 18 18 6',
  sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q7 7 0 14',
  layers:'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  pointer:'M8 11V4a2 2 0 0 1 4 0v7-3q4-1 4 2 4-1 4 3v3q0 6-6 6h-2q-3 0-5-3l-4-6q1-3 5 1Z'
};
function icon(id,size=20) {
  const solid = ["play","pause","prev","next"].includes(id);
  return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" aria-hidden="true" fill="'+(solid?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(solid?1.5:1.85)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>';
}
const experiments = [];
function define(spec) { experiments.push(spec); }
function range(key,name,min,max,value,tip,unit="",step=1) {
  return {key,name,min,max,value,tip,unit,step,type:"range"};
}
function choice(key,name,options,value,tip) { return {key,name,options,value,tip,type:"choice"}; }
const seedField = (value=42)=>({key:"seed",name:"随机种子",value,type:"seed",tip:"种子是随机过程的起始编号。同样的参数和种子会重现这次实验。"});
const clamp = (x,a,b)=>Math.min(b,Math.max(a,x));
const lerp = (a,b,t)=>a+(b-a)*t;
const seq = (n,fn=i=>i)=>Array.from({length:n},(_,i)=>fn(i));
const pick = (a,r)=>a[Math.floor(r()*a.length)];
const sum = a=>a.reduce((s,x)=>s+x,0);
function random(seed) {
  // Mulberry32. No shared mutable stream between separate experiments.
  let state = seed|0;
  return function() {
    state = (state+0x6D2B79F5)|0;
    let t=Math.imul(state^(state>>>15),1|state);
    t=(t+Math.imul(t^(t>>>7),61|t))^t;
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
function shuffle(a,r) {
  for(let i=a.length-1;i>0;i--) {
    const j=Math.floor(r()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
const blue="#325fea", navy="#172b4f", slate="#536b8d", mint="#159776", amber="#e48a26", coral="#dc664b";
function rect(c,x,y,w,h,fill,r=0,border) {
  c.beginPath(); c.roundRect(x,y,w,h,r);
  if(fill) { c.fillStyle=fill;c.fill(); }
  if(border) { c.lineWidth=1.5;c.strokeStyle=border;c.stroke(); }
}
function line(c,points,color,w=2,dashed=false) {
  c.beginPath(); for(const p of points) c.lineTo(...p);
  c.strokeStyle=color; c.lineWidth=w;
  c.lineJoin="round"; c.lineCap="round";
  if(dashed)c.setLineDash([5,7]); c.stroke(); if(dashed)c.setLineDash([]);
}
function poly(c,points,color,edge) {
  c.beginPath(); for(const p of points)c.lineTo(...p);
  c.closePath(); c.fillStyle=color;c.fill();
  if(edge) {c.strokeStyle=edge;c.lineWidth=.8;c.stroke();}
}
function dot(c,x,y,r,color,border,w=2) {
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);
  if(color){c.fillStyle=color;c.fill();}
  if(border){c.lineWidth=w;c.strokeStyle=border;c.stroke();}
}
function label(c,text,x,y,color=navy,size=18,weight=500,align="center") {
  size=Math.max(size,Math.min(22,c.minLabel||0));
  c.font=weight+" "+size+'px "Segoe UI","Microsoft YaHei",sans-serif';
  c.textAlign=align;c.textBaseline="middle";c.fillStyle=color;c.fillText(text,x,y);
}
function tag(c,text,x,y,color=blue,fill="#ffffff",w=text.length*17+24) {
  rect(c,x-w/2,y-16,w,32,fill,9);label(c,text,x,y,color,16,600);
}
function keyShape(c,x,y,s=1,color="#f4ac34") {
  c.save();c.translate(x,y);c.scale(s,s);
  dot(c,-8,0,6,null,color,4);line(c,[[-1,0],[14,0],[14,5]],color,4);line(c,[[8,1],[8,4]],color,3);
  c.restore();
}
function gridNeighbors(i,w,h) {
  return [i%w?i-1:-1,i%w<w-1?i+1:-1,i-w,i+w].filter(n=>n>=0&&n<w*h);
}
// Shortest route with four-way moves of equal cost.
function route(w,h,start,goal,blocked) {
  if (blocked(start)||blocked(goal))return [];
  const q=[start], from=new Map([[start,-1]]);
  for(let i=0;i<q.length;i++) {
    if(q[i]===goal) {
      const path=[]; for(let k=goal;k!==-1;k=from.get(k))path.push(k);
      return path.reverse();
    }
    for(const n of gridNeighbors(q[i],w,h))if(!blocked(n)&&!from.has(n)){q.push(n);from.set(n,q[i]);}
  }
  return [];
}
function withFrames(frames,draw,extra={}) {
  return {frames,count:frames.length,draw:(c,i,t,v)=>draw(c,frames[i],i,t,v),
    explain:i=>frames[i].note,...extra};
}
function gridProbe(w,h,x0,y0,u,describe) {
  return {w,h,describe,
    pos:k=>[x0+(k%w+.5)*u,y0+(Math.floor(k/w)+.5)*u],
    pick(x,y){
      const a=Math.floor((x-x0)/u),b=Math.floor((y-y0)/u);
      return a>=0&&a<w&&b>=0&&b<h?a+b*w:null;
    }
  };
}
