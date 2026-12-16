"use strict";
// The river diagram uses a real Voronoi subdivision, with a discrete distance to water.
const atlas = (() => {
  const r=random(27182),w=600,h=380,cols=23,rows=16;
  const cells=seq(cols*rows,i=>{
    const x=(i%cols+.05+.90*r())*w/cols, y=(Math.floor(i/cols)+.05+.9*r())*h/rows;
    const u=(x-306)/242,v=(y-194)/155,a=Math.atan2(v,u);
    const coast=1+.075*Math.cos(7*a)+.12*Math.sin(3*a)+.052*Math.cos(11*a);
    // The surrounding sea keeps the shoreline and the labels inside the drawing.
    const edge=i<cols||i>=(rows-1)*cols||i%cols===0||i%cols===cols-1;
    return {x,y,id:i,sea:edge||Math.hypot(u,v)>coast,near:[],d:Infinity,shade:r()};
  });
  // Clip the rectangle against the perpendicular bisector of every pair of sites.
  for(const c of cells) {
    let poly=[[0,0],[w,0],[w,h],[0,h]];
    for(const b of cells) {
      if(c===b)continue;
      const dx=b.x-c.x,dy=b.y-c.y,k=(dx*(b.x+c.x)+dy*(b.y+c.y))/2;
      const val=([x,y])=>x*dx+y*dy-k;
      const next=[];
      for(let i=0;i<poly.length;i++){
        const p=poly[i],q=poly[(i+1)%poly.length],a=val(p),f=val(q);
        if(a<=0)next.push(p);
        if((a<=0)!==(f<=0))next.push([lerp(p[0],q[0],a/(a-f)),lerp(p[1],q[1],a/(a-f))]);
      }
      poly=next;
    }
    c.path="M"+poly.map(([x,y])=>x.toFixed(2)+" "+y.toFixed(2)).join("L")+"Z";
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
      const dist=p=>(p.x-x)**2+(p.y-y)**2;
      const neighbor=cells.find(p=>p!==c&&Math.abs(dist(c)-dist(p))<1e-6);
      if(neighbor)c.near.push(neighbor);
    }
  }
  const queue=cells.filter(c=>c.sea);
  queue.forEach(c=>c.d=0);
  for(const c of queue)for(const n of c.near)if(!Number.isFinite(n.d)){
    n.d=c.d+1;queue.push(n);
  }
  const peaks=cells.filter(c=>c.d>=4).sort((a,b)=>b.d-a.d||a.x-b.x);
  function river(id) {
    const path=[cells[id]];
    for(const c of path){
      if(!c.d)break;
      const next=c.near.filter(n=>n.d===c.d-1).sort((a,b)=>b.y-a.y+.36*(a.x-b.x))[0];
      path.push(next);
    }
    return path;
  }
  const pathOf=points=>"M"+points.map(p=>p.x.toFixed(1)+" "+p.y.toFixed(1)).join("L");
  const greens=["#91d5e9","#f6d999","#a9d578","#70be7e","#55a886","#748f7c","#92a2a0","#b7bfba","#d7dedb"];
  function tile(c,step,id) {
    const color=step===0?(c.sea?"#a2dff2":"#b4dca0"):greens[Math.min(8,c.d)];
    return `<path d="${c.path}" fill="${color}" stroke="${step===0?"#f8fff8":color}" stroke-width="${step===0?1.1:.9}"/>
    <path d="${c.path}" fill="${c.shade>.5?"#fff":"#244f66"}" opacity="${Math.abs(c.shade-.5)*(step===0?.3:.15)}"/>
    ${!c.sea?`<path d="${c.path}" data-land="${c.id}" class="land-cell" fill="transparent"/>`:""}`;
  }
  function deco(c,step) {
    const {x,y,d,shade:t}=c;
    if(step===0)return `<circle cx="${x}" cy="${y}" r="2.4" fill="${d?"#306352":"#438ba5"}"/>`;
    if(!d)return t>.68?`<path d="M${x-7} ${y}q3 2.8 7 0t7 0" fill="none" stroke="white" stroke-opacity=".65" stroke-width="1.6"/>`:"";
    if(step===1)return `<text x="${x}" y="${y+4}" fill="${d<3?"#43562c":"#f8fffa"}" font-weight="650" font-size="13" text-anchor="middle">${d}</text>`;
    if(d>=4&&t<.69) {
      const s=.55+t*.64+(d-4)*.095;
      return `<g transform="translate(${x} ${y+7}) scale(${s})"><ellipse cx="4" cy="1" rx="21" ry="5" fill="#275954" opacity=".22"/>
        <path d="M-22 0 0 -34 23 0Z" fill="#829595"/><path d="M-22 0 0 -34 -3 -8 5 0Z" fill="#bdc5b8"/><path d="M0 -34 23 0 10 -3Z" fill="#607886"/>
        <path d="M-10 -18 0 -34 11 -17 5 -19 1 -14 -3 -21Z" fill="#fcffff"/><path d="M0 -34 11 -17 5 -19 1 -14Z" fill="#dce9f2"/></g>`;
    }
    if(d>=2&&t>.43)return seq(t>.8?3:2,j=>`<g transform="translate(${x-6+j*7} ${y+(j%2)*5}) scale(${.6+((t+j*.28)%1)*.43})">
      <ellipse cy="2" rx="7" ry="3" fill="#165250" opacity=".22"/><rect x="-1.2" y="-6" width="2.4" height="10" fill="#93673e"/>
      <path d="M-7 0-3-8H-5L0-19 6-8H4L7 0Z" fill="#176b57"/><path d="M-7 0-3-8H-5L0-19V0Z" fill="#319464"/></g>`).join("");
    return "";
  }
  function render(s) {
    const p=river(s.source),head=p[0],end=p.at(-1),d=pathOf(p);
    const coast=cells.filter(c=>!c.sea).map(c=>c.path).join("");
    const top=cells.filter(c=>c.sea).map(c=>tile(c,s.step)).join("");
    const land=cells.filter(c=>!c.sea).map(c=>tile(c,s.step)).join("");
    const label=(site,value,fill,dy)=>{
      const side=site.y+dy<19||site.y+dy>361;
      const lx=site.x+(side?(site.x>300?-55:55):0);
      return `<g transform="translate(${clamp(lx,48,552)} ${clamp(site.y+dy,19,361)})">`+
        `<rect x="-36" y="-14" width="72" height="28" rx="9" fill="white" stroke="#e4eff8"/><text text-anchor="middle" y="5" font-size="15" font-weight="650" fill="${fill}">${value}</text></g>`;
    };
    const path=s.step===2?`<path d="${d}" fill="none" stroke="#daffff" stroke-width="9" stroke-linejoin="round"/>
      <path d="${d}" fill="none" stroke="#1678ed" stroke-width="6" stroke-linejoin="round"/>
      <path class="flow" d="${d}" fill="none" stroke="#adf5ff" stroke-width="2.5" stroke-dasharray="4 11" stroke-linecap="round"/>
      <circle cx="${end.x}" cy="${end.y}" r="6" fill="#047be5" stroke="white" stroke-width="3"/>
      ${label(end,"入海口","#1a69bb",end.y>=head.y?26:-26)}`:"";
    const border=s.step===0?"":`<path d="${coast}" fill="#8ddfcb" stroke="#89e4de" stroke-width="20" stroke-linejoin="round" opacity=".8"/>
      <path d="${coast}" fill="#bfdedf" stroke="#eefdd9" stroke-width="6" stroke-linejoin="round"/>`;
    return top+border+land+`<g pointer-events="none">${cells.map(c=>deco(c,s.step)).join("")}
      <path d="${head.path}" stroke="#1759da" stroke-width="2" fill="#fff" fill-opacity=".13"/>
      ${path}<circle cx="${head.x}" cy="${head.y}" r="9" fill="#f48b26" stroke="white" stroke-width="3"/>
      ${label(head,s.step===2?"源头":s.step===0?"选中点":head.d+" 级","#985016",end.y>=head.y?-29:29)}
      <g transform="translate(48 45)"><path d="M0 -18 10 11 0 5 -10 11Z" fill="white"/><path d="M0 -18V5L-10 11Z" fill="#366787"/><text x="0" y="-23" font-size="12" font-weight="700" fill="#366787" text-anchor="middle">N</text></g></g>`;
  }
  return {cells,peaks,river,render};
})();
