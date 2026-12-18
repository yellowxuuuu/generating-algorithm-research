"use strict";
// A state is a dissection of one envelope into open rectangles, plus a set
// of gaps in their shared edges. Room indices only live for one evaluation.
// A wall's a=0 means x=p, running from z=lo to z=hi. a=1 swaps x and z.
const Rooms=(()=>{
  const height=3.26, radius=.25, minSide=2.35, jamb=.54, temperature=.66;
  const kinds=["split","merge","pivot","slide","door","open","close","swap"];
  const area=r=>(r[2]-r[0])*(r[3]-r[1]);
  function random(seed){
    let s=seed|0;
    return ()=>{
      // Keep the generator on its 32-bit cycle even on very long walks.
      let x=s=(s+0x6d2b79f5)|0;
      x=Math.imul(x^x>>>15,x|1);
      x^=x+Math.imul(x^x>>>7,x|61);
      return ((x^x>>>14)>>>0)/4294967296;
    };
  }
  const clamp=(n,l,h)=>Math.min(h,Math.max(l,n));
  const point=(a,p,t)=>a?[t,p]:[p,t];
  const bounds=(a,p,lo,hi,d)=>[...point(a,p-d,lo),...point(a,p+d,hi)];
  const doorKey=d=>[d.a,d.p,d.lo,d.hi].join("/");
  const sizeOK=r=>Math.min(r[2]-r[0],r[3]-r[1])>=minSide&&area(r)>=8;
  function edges(rs){
    const list=[];
    for(let i=0;i<rs.length;i++){
      const r=rs[i];
      for(let j=0;j<i;j++){
        const s=rs[j];
        for(let a=0;a<2;a++){
          if(r[a+2]!==s[a]&&s[a+2]!==r[a])continue;
          const b=1-a,lo=Math.max(r[b],s[b]),hi=Math.min(r[b+2],s[b+2]);
          if(hi>lo)list.push({a,p:Math.max(r[a],s[a]),lo,hi,i,j});
        }
      }
    }
    return list;
  }
  function aperture(e,rng){
    const max=Math.min(3.55,e.hi-e.lo-2*jamb);
    if(max<1.03)return;
    const width=1.03+(max-1.03)*rng()**1.25;
    const lo=e.lo+jamb+rng()*(e.hi-e.lo-2*jamb-width);
    return {a:e.a,p:e.p,lo,hi:lo+width};
  }
  // Walls are identified by their physical intervals, doors survive edits
  // in world space. A T-junction landing in an opening invalidates a draft.
  function inspect(rs,doors,outer){
    let shape=0,passage=0;
    for(const r of rs){
      const w=r[2]-r[0],h=r[3]-r[1],ratio=Math.max(w/h,h/w);
      if(!sizeOK(r)||area(r)>88||ratio>3.85)return "size";
      if(r[0]<outer[0]||r[1]<outer[1]||r[2]>outer[2]||r[3]>outer[3])return "bounds";
      // Two modes, a narrow gallery or a compact room.
      const compact=1.7*Math.log(ratio/1.32)**2+1.6*Math.log(area(r)/25)**2;
      const gallery=.42+4*Math.log(ratio/2.87)**2+2.2*Math.log(Math.min(w,h)/2.86)**2;
      shape+=Math.min(compact,gallery);
    }
    const walls=edges(rs),n=rs.length,adj=Array.from({length:n},()=>[]);
    for(const d of doors){
      const e=walls.find(w=>w.a===d.a&&w.p===d.p&&d.lo>=w.lo+jamb-1e-7&&d.hi<=w.hi-jamb+1e-7);
      if(!e||e.door||d.hi-d.lo<1.019)return "jamb";
      e.door=d;
      adj[e.i].push(e.j);adj[e.j].push(e.i);
      const t=(d.lo+d.hi-e.lo-e.hi)/(e.hi-e.lo);
      passage+=.55*t*t+.32*Math.max(0,1.45-d.hi+d.lo)**2;
    }
    // Count turns in the room graph from every room. Test connectivity
    // before scoring: a very good shape can never buy a disconnected plan.
    let hops=0,dead=0;
    const q=new Int16Array(n),dist=new Int16Array(n);
    for(let i=0;i<n;i++){
      if(adj[i].length===1)dead++;
      if(adj[i].length>3)passage+=.88*(adj[i].length-3)**2;
      dist.fill(-1);dist[i]=0;q[0]=i;
      let tail=1;
      for(let k=0;k<tail;k++){
        const v=q[k];
        for(const u of adj[v])if(dist[u]===-1){
          dist[u]=dist[v]+1;hops+=dist[u];q[tail++]=u;
        }
      }
      if(tail!==n)return "island";
    }
    hops/=n*(n-1);
    const circulation=.81*dead+1.7*hops+.28*(doors.length-n*1.23)**2;
    const density=.29*(n-area(outer)/25)**2;
    const energy=shape+passage+circulation+density;
    return {rs,doors,outer,walls,adj,hops,dead,energy,cost:{shape,passage,circulation,density}};
  }
  function joined(e,rs){
    const a=1-e.a,r=rs[e.i],s=rs[e.j];
    return r[a]===s[a]&&r[a+2]===s[a+2];
  }
  function proposal(state,rng,forced){
    const {rs,walls,outer}=state;
    const pick=xs=>xs[Math.floor(xs.length*rng())];
    const op=forced||pick(["split","split","merge","merge","pivot","slide","slide","slide","slide","door","door","door","open","close","swap","swap"]);
    let next=rs.slice(),ds=state.doors.slice(),reason="site";
    const invalid=()=>({op,reason});
    const remove=d=>{ds=ds.filter(x=>x!==d);};
    function divide(r,a){
      const b=1-a,len=r[a+2]-r[a];
      const margin=Math.max(minSide,8/(r[b+2]-r[b]));
      if(len<=margin*2)return false;
      const p=r[a]+margin+rng()*(len-2*margin);
      const l=r.slice(),h=r.slice();
      l[a+2]=h[a]=p;
      const d=aperture({a,p,lo:r[b],hi:r[b+2]},rng);
      if(!d)return false;
      next=next.filter(x=>x!==r);next.push(l,h);ds.push(d);
      return true;
    }
    if(op==="split"){
      const r=pick(rs.filter(x=>Math.max(x[2]-x[0],x[3]-x[1])>2*minSide));
      if(!r)return invalid();
      const wide=r[2]-r[0]>r[3]-r[1]?0:1;
      if(!divide(r,rng()<.8?wide:1-wide))return invalid();
    }else if(op==="merge"||op==="pivot"){
      const e=pick(walls.filter(w=>joined(w,rs)));
      if(!e)return invalid();
      const a=e.a,r=rs[e.i],s=rs[e.j],m=r.slice();
      m[a]=Math.min(r[a],s[a]);m[a+2]=Math.max(r[a+2],s[a+2]);
      next=next.filter(x=>x!==r&&x!==s);
      if(e.door)remove(e.door);
      if(op==="merge")next.push(m);
      else if(!divide(m,1-a))return invalid();
    }else if(op==="slide"){
      // Slide a whole straight run with its T-junctions. Ends can pass a
      // junction on the other side, changing who shares a wall with whom.
      const e=pick(walls),a=e.a;
      const p=e.p+(rng()-.5)*3.8;
      next=rs.map(r=>{
        if(r[a]!==e.p&&r[a+2]!==e.p)return r;
        const v=r.slice();v[r[a]===e.p?a:a+2]=p;return v;
      });
      ds=ds.map(d=>d.a===a&&d.p===e.p?{...d,p}:d);
    }else{
      const old=pick(walls.filter(w=>w.door));
      if(op!=="open")remove(old.door);
      if(op!=="close"){
        const e=op==="door"?old:pick(walls.filter(w=>!w.door&&w.hi-w.lo>=2.12));
        if(!e)return invalid();
        const d=aperture(e,rng);
        if(!d)return invalid();
        ds.push(d);
      }
    }
    const result=inspect(next,ds,outer);
    if(typeof result==="string")return {op,reason:result};
    return {op,next:result};
  }
  // The exact set of changed render batches includes both retired and
  // incoming geometry. Decorations stay inside their batch envelopes.
  function parts(s){
    if(s.parts)return s.parts;
    const map=new Map();
    for(const r of s.rs)map.set("r/"+r.join("/"),{r,box:r});
    for(const e of s.walls){
      const key="w/"+doorKey(e)+(e.door?"/"+doorKey(e.door):"");
      map.set(key,{e,box:bounds(e.a,e.p,e.lo-.11,e.hi+.11,.74)});
    }
    s.parts=map;return map;
  }
  function difference(s,t){
    const a=parts(s),b=parts(t),gone=[],born=[];
    for(const [key,part] of a)if(!b.has(key))gone.push(part);
    for(const [key,part] of b)if(!a.has(key))born.push(part);
    return {gone,born};
  }
  // Project the full-height prism against each camera plane. Maximizing
  // each plane separately is conservative even at steep camera pitches.
  function sight(x,z,yaw=0,aspect=16/9,pitch=.064,fov=66,y=1.62){
    const c=Math.cos(yaw),s=Math.sin(yaw),v=Math.tan(fov*Math.PI/360);
    const f=[-s*Math.cos(pitch),-c*Math.cos(pitch),Math.sin(pitch)];
    const right=[c,-s,0],up=[s*Math.sin(pitch),c*Math.sin(pitch),Math.cos(pitch)];
    const planes=[f];
    for(const sign of [-1,1]){
      planes.push(f.map((n,i)=>n*v*aspect+sign*right[i]));
      planes.push(f.map((n,i)=>n*v+sign*up[i]));
    }
    const lines=planes.map(([a,b,h])=>[a,b,Math.max(-y*h,(height-y)*h)+.14*Math.hypot(a,b,h)-a*x-b*z]);
    return {x,z,yaw,lines};
  }
  const seen=(r,g)=>g.lines.every(([a,b,d])=>a*r[a>0?2:0]+b*r[b>0?3:1]+d>=0);
  function guard(change,views){
    for(const group of [change.gone,change.born])for(const part of group){
      const r=part.box;
      for(const g of views){
        if(seen(r,g))return "sight";
        if(Math.hypot(g.x-clamp(g.x,r[0],r[2]),g.z-clamp(g.z,r[1],r[3]))<1.05)return "feet";
      }
    }
    return "";
  }
  // The proposal families have unequal reverse probabilities. This is a
  // Metropolis-style search heuristic, not an unbiased posterior sampler.
  const chance=(delta,t)=>delta<=0?1:t<=0?0:Math.exp(-delta/t);
  function attempt(s,rng,views=[],t=temperature,op){
    const move=proposal(s,rng,op);
    if(!move.next)return move;
    if(views.length){
      move.change=difference(s,move.next);
      const reason=guard(move.change,views);
      if(reason)return {...move,reason};
    }
    move.delta=move.next.energy-s.energy;
    move.u=rng();move.prob=chance(move.delta,t);
    if(move.u>=move.prob)move.reason="energy";
    return move;
  }
  function initial(rng){
    const w=25+rng()*4,h=19+rng()*4,outer=[-w/2,-h/2,w/2,h/2];
    let rs=[outer];
    // Start with empty space. Introduce a single wall at a time and derive
    // the first door graph from the resulting contacts, never from a grid.
    while(rs.length<Math.round(w*h/25)){
      const r=rs.reduce((a,b)=>area(a)>area(b)?a:b);
      const a=(r[2]-r[0])*(.72+rng()*.56)>r[3]-r[1]?0:1;
      const k=clamp(.29+rng()*.42,minSide/(r[a+2]-r[a]),1-minSide/(r[a+2]-r[a]));
      const p=r[a]+k*(r[a+2]-r[a]);
      const l=r.slice(),u=r.slice();l[a+2]=u[a]=p;
      if(!sizeOK(l)||!sizeOK(u))continue;
      rs=rs.filter(x=>x!==r);rs.push(l,u);
    }
    const ds=[],links=edges(rs).map(e=>[rng(),e]).sort((x,y)=>x[0]-y[0]);
    const labels=rs.map((_,i)=>i);
    for(const [,e] of links){
      const d=aperture(e,rng);
      if(!d)continue;
      const a=labels[e.i],b=labels[e.j];
      if(a===b&&rng()>.33)continue;
      ds.push(d);
      for(let i=0;i<labels.length;i++)if(labels[i]===a)labels[i]=b;
    }
    const s=inspect(rs,ds,outer);
    return typeof s==="string"?initial(rng):s;
  }
  function spawn(s){
    // Pick a walkable line of sight through an actual opening facing north.
    let best=-Infinity,spot;
    for(const e of s.walls){
      if(e.a!==1||!e.door)continue;
      const r=s.rs[e.i][1]===e.p?s.rs[e.i]:s.rs[e.j];
      const x=(e.door.lo+e.door.hi)/2,z=e.p+Math.min(3.7,r[3]-r[1]-1.18);
      let through=0;
      for(const w of s.walls)if(w.a===1&&w.p<e.p&&w.door&&w.door.lo<x&&w.door.hi>x)through++;
      const score=e.door.hi-e.door.lo+.3*(z-e.p)-.19*Math.hypot(x,z)+.55*through;
      if(score>best){spot={x,z};best=score;}
    }
    return spot;
  }
  class Chain{
    constructor(seed,t=temperature){
      this.seed=seed;this.rng=random(seed);this.t=t;this.accepted=0;this.tries=0;
      do{
        this.s=initial(this.rng);
        for(let i=0;i<360;i++)this.try([]);
        this.start=spawn(this.s);
      }while(!this.start);
      this.accepted=0;this.tries=0;
    }
    try(views){
      const move=attempt(this.s,this.rng,views,this.t);
      this.tries++;
      if(!move.reason){this.s=move.next;this.accepted++;}
      return move;
    }
    step(views,limit=16){
      for(let i=0;i<limit;i++){
        const move=this.try(views);
        if(!move.reason)return move;
      }
    }
  }
  return {Chain,inspect,initial,random,sight,seen,guard,attempt,chance,parts,difference,
    spawn,point,bounds,area,height,radius,jamb,temperature,kinds,clamp};
})();
