"use strict";
// Dimensions include chair pullout / drawer travel. Positions are continuous;
// only the directions are quantised to the four wall normals.
const Life=(()=>{
  const {area,point,clamp}=Rooms;
  const size={
    sofa:[2.12,.93],tea:[1.21,.64],seat:[.84,.86],shelf:[1.38,.46],
    desk:[1.69,1.19],chest:[1.15,.82],fern:[.72,.72],lamp:[.43,.43],
    bed:[1.78,2.19],night:[.52,.48],closet:[1.47,.64],rack:[1.22,.55],
    sink:[1.75,.68],range:[1.47,.66],dine:[1.96,1.96],cart:[.94,.54]
  };
  const roles={
    living:["sofa","tea","seat","lamp","fern","shelf","chest","rack"],
    study:["desk","shelf","seat","lamp","shelf","fern","chest","cart"],
    sleep:["bed","night","closet","lamp","night","rack","fern","chest"],
    cook:["sink","range","cart","dine","chest","fern","shelf","lamp"],
    dining:["dine","chest","cart","fern","shelf","lamp","rack","seat"]
  };
  const names=Object.keys(roles),pick=(arr,rng)=>arr[Math.floor(rng()*arr.length)];
  const mid=r=>[(r[0]+r[2])/2,(r[1]+r[3])/2];
  const expand=(r,m)=>[r[0]-m,r[1]-m,r[2]+m,r[3]+m];
  const touches=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
  const gap=(x,z,b)=>Math.hypot(x-clamp(x,b[0],b[2]),z-clamp(z,b[1],b[3]));
  const along=(e,d)=>point(e.a,e.p+d,(e.lo+e.hi)/2);
  function context(r,walls){
    const exits=[],views=[],pad=[];
    for(const e of walls){
      const sign=r[e.a]===e.p?1:-1;
      if(e.door){
        const d=e.door,center=(d.lo+d.hi)*.5;
        const near=e.p+sign*1.03;
        pad.push([...point(e.a,Math.min(e.p,near),d.lo-.09),...point(e.a,Math.max(e.p,near),d.hi+.09)]);
        exits.push(point(e.a,e.p+sign*.62,center));
      }else if(e.sky!=null)views.push(along(e,0));
    }
    return {r,walls,exits,views,pad,inside:expand(r,-.164)};
  }
  function item(kind,x,z,a,sign,rng){
    const [w,d]=size[kind],hx=(a?w:d)/2,hz=(a?d:w)/2;
    return {kind,x,z,a,sign,w,d,box:[x-hx,z-hz,x+hx,z+hz],seed:rng()*1e8|0,on:false};
  }
  function fits(c,list,o){
    const b=o.box,r=c.inside;
    if(b[0]<r[0]||b[2]>r[2]||b[1]<r[1]||b[3]>r[3]||c.pad.some(p=>touches(b,p)))return false;
    return !list.some(q=>touches(expand(q.box,.052),b));
  }
  // Exact axis-aligned free-space decomposition for a square 62 cm wide.
  // A circle of radius .25 fits everywhere reached by this larger square.
  function routes(c,list,details=false){
    const r=expand(c.r,-.47),solids=list.map(o=>expand(o.box,.31));
    const xs=[r[0]],ys=[r[1]];
    for(const s of solids)for(const a of [0,1])for(const k of [a,a+2])
      if(s[k]>r[a]&&s[k]<r[a+2])(a?ys:xs).push(s[k]);
    xs.push(r[2]);ys.push(r[3]);xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);
    const w=xs.length-1,h=ys.length-1,free=new Int8Array(w*h);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=(xs[i]+xs[i+1])*.5,z=(ys[j]+ys[j+1])*.5;
      if(!solids.some(s=>s[0]<x&&x<s[2]&&s[1]<z&&z<s[3]))free[j*w+i]=1;
    }
    const cell=([x,z])=>xs.findIndex(a=>a>x)-1+(ys.findIndex(a=>a>z)-1)*w;
    const start=c.exits.length?cell(c.exits[0]):free.indexOf(1);
    if(start<0||free[start]!==1)return false;
    const q=[start],parent=details?new Int16Array(w*h).fill(-1):null;
    free[start]=2;
    for(let k=0;k<q.length;k++){
      const i=q[k];
      for(const j of [i-w,i+w,i%w?i-1:-1,i%w<w-1?i+1:-1])if(free[j]===1){
        free[j]=2;q.push(j);if(parent)parent[j]=i;
      }
    }
    if(c.exits.some(p=>free[cell(p)]!==2))return false;
    // Reserve a usable patch on the front side of a desk, seat or drawer.
    for(const o of list)if(!["lamp","fern","tea","night","dine","cart"].includes(o.kind)){
      const [dx,dz]=point(o.a,o.sign*(o.d/2+.37),0);
      const p=[o.x+dx,o.z+dz];
      if(p[0]<=r[0]||p[0]>=r[2]||p[1]<=r[1]||p[1]>=r[3]||free[cell(p)]!==2)return false;
    }
    if(!details)return true;
    const path=p=>{
      const result=[p];
      for(let i=cell(p);i>=0;i=parent[i]){
        const a=i%w,b=Math.floor(i/w);
        result.push([(xs[a]+xs[a+1])/2,(ys[b]+ys[b+1])/2]);
      }
      return result;
    };
    return {path,free,xs,ys,w};
  }
  function pose(c,list,kind,rng){
    const r=c.inside,[w,d]=size[kind],pair=list.find(q=>q.kind===({tea:"sofa",night:"bed",lamp:"seat",range:"sink"})[kind]);
    let a=rng()<.5?0:1,s=rng()<.5?1:-1;
    if(pair&&rng()<.64){
      a=pair.a;s=pair.sign;
      let t,p;
      if(kind==="tea"){t=(rng()-.5)*.75;p=(pair.d+d)*.5+.42+rng()*.34;}
      else {t=(rng()<.5?-1:1)*((pair.w+w)/2+.08+rng()*.23);p=(d-pair.d)/2;}
      const [dx,dz]=point(a,p*s,t);
      return item(kind,pair.x+dx,pair.z+dz,a,s,rng);
    }
    const b=1-a,lo=r[b]+w*.5+.013,hi=r[b+2]-w*.5-.013;
    const t=lo+rng()*(hi-lo);
    const float=kind==="tea"||kind==="dine"||(["lamp","seat","fern"].includes(kind)&&rng()<.23);
    const span=r[a+2]-r[a]-d;
    const p=r[a+(s<0?2:0)]+s*(d/2+(float?span*(.14+.72*rng()):.018+rng()*.045));
    return item(kind,...point(a,p,t),a,s,rng);
  }
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  function paired(role,other){
    if(role===other)return 1.25;
    const names=[role,other].sort().join("/");
    return ({"cook/dining":-1.45,"dining/living":-1.1,"sleep/study":-.56,
      "cook/sleep":2.5,"dining/sleep":1.24,"living/study":-.52})[names]||0;
  }
  function roleCost(c,role,neighbors){
    const through=Math.max(0,c.exits.length-1);
    return (role==="sleep"?1.4*through:role==="study"?.42*through:role==="living"?-.39*through:0)
      +(role==="study"&&!c.views.length?1:0)+(role==="dining"&&area(c.r)<22?1.3:0)
      +neighbors.reduce((n,q)=>n+paired(role,q),0);
  }
  function score(c,list,role){
    const has=k=>list.find(q=>q.kind===k),want=roles[role];
    const primary=has(want[0]);
    const use=(primary?0:4.8)+(has(want[1])?0:2.5)+(has(want[2])?0:.62);
    let reach=0,privacy=0,light=0,comfort=0;
    if(primary){
      const {x,z,a,sign:s}=primary,b=has(want[1]);
      if(b){
        const du=a?b.x-x:b.z-z,dv=s*(a?b.z-z:b.x-x);
        if(role==="living")reach=Math.min(5,Math.abs(du)*1.25+Math.abs(dv-1.4)*1.88);
        if(role==="sleep")reach=Math.min(5,Math.abs(Math.abs(du)-1.28)+Math.abs(dv+.78)*1.65);
        if(role==="cook")reach=Math.min(4,Math.abs(dist(primary,b)-1.83)*1.2);
        if(role==="study"||role==="dining")reach=Math.max(0,dist(primary,b)-2.65)*.86;
      }
      if(role==="study"||role==="living"||role==="dining"){
        const lightAt=c.views.length?Math.min(...c.views.map(p=>Math.hypot(p[0]-x,p[1]-z))):4;
        light=(role==="study"?.83:.27)*Math.max(0,lightAt-1.55);
      }
      if(role==="sleep")for(const p of c.exits){
        const off=Math.abs(a?p[0]-x:p[1]-z);
        privacy+=Math.max(0,1.55-off)+Math.max(0,1.8-gap(...p,primary.box));
      }
    }
    // Can a seated person use the lamp and reach a book or a cup?
    // Discourage seating directly in the desire line through an opening.
    for(const q of list)if(q.kind==="seat"||q.kind==="sofa"){
      const lamp=has("lamp");
      if(lamp)comfort+=.66*Math.max(0,dist(q,lamp)-1.69);
      if(q.kind==="seat"){
        const companion=has("tea")||has("shelf")||has("desk");
        if(companion){
          const forward=(q.a?companion.z-q.z:companion.x-q.x)*q.sign;
          comfort+=.51*Math.max(0,dist(q,companion)-2.3)+.66*Math.max(0,-forward);
        }
      }
      for(const [x,z] of c.exits)comfort+=1.12*Math.max(0,1.72-gap(x,z,q.box));
    }
    // Standing room and visual rhythm. A bare room and a jammed room
    // both cost more than one with a usable area around its main activity.
    const occupied=list.reduce((n,o)=>n+o.w*o.d,0)/area(c.r);
    const density=12*Math.abs(occupied-.235)+.57*Math.max(0,Math.min(7,Math.round(area(c.r)/4.8))-list.length);
    return {use,reach,light,privacy,density,comfort,total:use+reach+light+privacy+density+comfort};
  }
  function draft(c,role,rng){
    const list=[],wanted=roles[role];
    const n=Math.min(8,Math.max(4,Math.round(area(c.r)/4.1+rng()*2)));
    for(let i=0;i<n;i++){
      let kind=wanted[i];
      if(i>1&&rng()<.26)kind=pick(["lamp","fern","chest","rack","seat","shelf"],rng);
      for(let k=0;k<12;k++){
        const o=pose(c,list,kind,rng);
        if(!fits(c,list,o))continue;
        if(!routes(c,list.concat(o)))continue;
        list.push(o);break;
      }
    }
    return {role,list,score:score(c,list,role)};
  }
  function furnish(c,neighbors,rng,count=7,role=null){
    const choices=names.map(name=>({name,v:roleCost(c,name,neighbors)+rng()*3.28})).sort((a,b)=>a.v-b.v);
    role=role||choices[0].name;
    const all=Array.from({length:count},()=>draft(c,role,rng));
    const best=all.reduce((a,b)=>a.score.total<b.score.total?a:b);
    return {...best,first:all[0].score};
  }
  return {size,names,roles,item,context,mid,expand,touches,gap,fits,routes,pose,roleCost,score,draft,furnish};
})();
