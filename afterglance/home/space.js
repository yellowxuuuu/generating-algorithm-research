"use strict";
// The active dissection is a cache. Every edge of it lies beyond the
// player's far plane. Only WHOLE rooms are evicted, including on reversal.
const Home=(()=>{
  const {clamp,area,point,bounds}=Rooms;
  const MIN=3.9,MAX=8.65,FAR=14.6;
  const rect=(a,p,q,l,h)=>[...point(a,Math.min(p,q),l),...point(a,Math.max(p,q),h)];
  const center=r=>Life.mid(r),key=e=>[e.a,e.p,e.lo,e.hi].join("/");
  const pick=(a,rng)=>a[Math.floor(rng()*a.length)];
  function segments(l,h,rng){
    const n=Math.max(Math.ceil((h-l)/MAX),Math.min(Math.floor((h-l)/MIN),Math.round((h-l)/(5.04+rng()*1.25))));
    const list=[];
    for(let i=n;i>1;i--){
      const w=clamp((h-l)/i+(rng()-.5)*2.3,Math.max(MIN,h-l-MAX*(i-1)),Math.min(MAX,h-l-MIN*(i-1)));
      list.push([l,l+w]);l+=w;
    }
    list.push([l,h]);return list;
  }
  function seedPlan(rng){
    const rs=[],outer=[-26-rng()*2,-26-rng()*2,26+rng()*2,26+rng()*2];
    function branch(r){
      const w=r[2]-r[0],d=r[3]-r[1];
      if(Math.max(w,d)<=MAX){rs.push(r);return;}
      const a=w>d?0:1,len=Math.max(w,d),l=r.slice(),h=r.slice();
      l[a+2]=h[a]=r[a]+clamp((.32+rng()*.36)*len,MIN,len-MIN);
      branch(l);branch(h);
    }
    branch(outer);
    return {rs,outer};
  }
  function frontier(s,a,sign,eye,rng){
    const b=1-a,k=a+(sign>0?2:0),opp=a+(sign<0?2:0);
    const outer=s.outer.slice(),depth=sign*(outer[k]-eye);
    // A new door can invalidate the adjoining room's furniture. Reserve
    // one maximum room depth plus the player's swept distance beyond FAR.
    if(depth<24.6){
      const p=outer[k],q=p+sign*(4.55+2.69*rng());
      const fresh=segments(outer[b],outer[b+2],rng).map(([l,h])=>rect(a,p,q,l,h));
      outer[k]=q;
      return {rs:s.rs.concat(fresh),outer,op:"grow"};
    }
    if(depth<=38.3)return null;
    const line=eye+sign*24.6;
    const rs=s.rs.filter(r=>sign*(r[opp]-line)<=0);
    const rim=rs.filter(r=>sign*(r[k]-line)>0);
    const q=sign*(Math.max(...rim.map(r=>sign*r[k]))+4.26);
    for(const r of rim){
      for(const [x,y] of segments(Math.min(q,r[k]),Math.max(q,r[k]),rng))
        rs.push(rect(a,x,y,r[b],r[b+2]));
    }
    outer[k]=q;
    return {rs,outer,op:"forget"};
  }
  function opening(e,rng){
    const len=e.hi-e.lo,span=Math.min(2.85,len-.82);
    const w=1.06+(span-1.06)*rng()**1.4;
    const lo=e.lo+.41+(len-.82-w)*rng();
    return {lo,hi:lo+w};
  }
  function face(e,rng,door=false,window=false){
    const {a,p,lo,hi}=e;
    const sky=!door&&hi-lo>2.12&&(window||rng()<.32)?(rng()*1000000|0):null;
    return {a,p,lo,hi,door:door?opening(e,rng):null,sky,seed:e.seed??(rng()*1e8|0)};
  }
  function graph(rs,outer,rng,old=null,replace=null){
    const walls=[],links=[],sides=new Map(rs.map(r=>[r,[]])),lookup=new Map(),parent=new Map();
    const root=r=>{while(parent.has(r))r=parent.get(r);return r;};
    const join=(r,q)=>{r=root(r);q=root(q);if(r!==q)parent.set(r,q);};
    for(let a=0;a<2;a++){
      const b=1-a,starts=new Map();
      for(const r of rs){
        if(!starts.has(r[a]))starts.set(r[a],[]);
        starts.get(r[a]).push(r);
      }
      for(const r of rs)for(const q of starts.get(r[a+2])||[]){
        const p=r[a+2],lo=Math.max(r[b],q[b]),hi=Math.min(r[b+2],q[b+2]);
        if(hi<=lo)continue;
        const k=[a,p,lo,hi].join("/"),prev=old?.lookup.get(k);
        const e=prev?(replace&&prev===replace.was?replace.now:prev):face({a,p,lo,hi},rng);
        const link={r,q,k,e,prev};
        if(e.door)join(r,q);
        links.push(link);
      }
    }
    // New contacts first form a spanning forest. Surviving doors stay
    // fixed; an edit that needs to destroy connectivity is refused.
    const eligible=links.filter(l=>!l.e.door&&l.e.hi-l.e.lo>=1.89&&(!l.prev||
      (outer!==old.outer&&(!old.sides.has(l.r)||!old.sides.has(l.q)))));
    for(let i=eligible.length-1;i>0;i--){
      const j=Math.floor(rng()*(i+1));[eligible[i],eligible[j]]=[eligible[j],eligible[i]];
    }
    for(const l of eligible){
      const {r,q}=l;
      if(root(r)!==root(q)||rng()<.28){
        l.e=face(l.e,rng,true);join(r,q);
      }
    }
    if(rs.some(r=>root(r)!==root(rs[0])))return;
    const neighbors=new Map(rs.map(r=>[r,[]]));
    for(const {r,q,k,e} of links){
      walls.push(e);lookup.set(k,e);sides.get(r).push(e);sides.get(q).push(e);
      if(e.door){neighbors.get(r).push(q);neighbors.get(q).push(r);}
    }
    return {outer,rs,sides,lookup,walls,neighbors,life:new Map()};
  }
  function prepare(s,old,rng,focus){
    for(const r of s.rs){
      const prev=old?.life.get(r),near=Life.gap(...focus,r)<11;
      const c=Life.context(r,s.sides.get(r));
      if(prev){
        const sides=old.sides.get(r);
        if(sides.length===c.walls.length&&c.walls.every(e=>sides.includes(e))){
          s.life.set(r,prev);continue;
        }
        if(prev.list.every(o=>Life.fits(c,[],o))&&Life.routes(c,prev.list)){
          s.life.set(r,{...prev,score:Life.score(c,prev.list,prev.role)});continue;
        }
      }
      const neighbors=s.neighbors.get(r).map(n=>s.life.get(n)?.role||old?.life.get(n)?.role).filter(Boolean);
      s.life.set(r,Life.furnish(c,neighbors,rng,near?6:2,prev?.role));
    }
    return s;
  }
  function cost(s){
    let n=0;
    for(const r of s.rs){
      const v=s.life.get(r),d=s.neighbors.get(r),c=Life.context(r,s.sides.get(r));
      n+=Life.roleCost(c,v.role,d.map(q=>s.life.get(q).role))*.28;
      n+=.65*Math.log(area(r)/32)**2+.42*Math.max(d.length-3,0)**2+.27*(d.length===1);
      n+=.14*v.score.total;
    }
    return n;
  }
  function roomEdit(s,r,rng){
    const rs=s.rs.slice(),w=r[2]-r[0],h=r[3]-r[1],a=w>h?0:1;
    if(Math.max(w,h)>MIN*2&&rng()<.73){
      const l=r.slice(),u=r.slice();
      l[a+2]=u[a]=r[a]+MIN+rng()*(Math.max(w,h)-MIN*2);
      rs.splice(rs.indexOf(r),1,l,u);
      return {rs,op:"split"};
    }
    const e=pick(s.sides.get(r),rng);
    if(!e)return;
    const b=1-e.a;
    const other=rs.find(q=>q!==r&&q[b]===r[b]&&q[b+2]===r[b+2]&&s.sides.get(q).includes(e));
    if(other&&w*h+area(other)<=MAX*(e.hi-e.lo)&&rng()<.79){
      const j=r.slice();
      j[e.a]=Math.min(r[e.a],other[e.a]);j[e.a+2]=Math.max(r[e.a+2],other[e.a+2]);
      return {rs:rs.filter(q=>q!==r&&q!==other).concat([j]),op:"merge"};
    }
    const shift=(rng()-.5)*2.8;
    if(Math.abs(shift)<.14)return;
    // Move the connected run only. Other collinear walls may be unrelated.
    const run=new Set([r]);let low=e.lo,high=e.hi;
    for(let changed=true;changed;){
      changed=false;
      for(const q of rs)if((q[e.a]===e.p||q[e.a+2]===e.p)&&q[b]<high&&q[b+2]>low){
        run.add(q);
        if(q[b]<low||q[b+2]>high){low=Math.min(low,q[b]);high=Math.max(high,q[b+2]);changed=true;}
      }
    }
    for(const v of run){
      const t=v.slice();t[v[e.a]===e.p?e.a:e.a+2]+=shift;
      const len=t[e.a+2]-t[e.a];
      if(len<MIN||len>MAX)return;
      rs[rs.indexOf(v)]=t;
    }
    return {rs,op:"slide"};
  }
  function structure(s,r,rng,focus,{temperature=1}={}){
    let op,replace,rs=s.rs;
    if(rng()<.5){
      const edit=roomEdit(s,r,rng);if(!edit)return;
      op=edit.op;rs=edit.rs;
    }else{
      const was=pick(s.sides.get(r),rng);
      if(!was||was.hi-was.lo<1.89)return;
      const keep=was.door&&rng()<.48;
      const now=face(was,rng,keep||!was.door&&rng()<.58,was.sky===null);
      if(!was.door&&!now.door&&was.sky===null&&now.sky===null)return;
      op=now.door?(was.door?"shift":"open"):was.door?"seal":"window";
      replace={was,now};
    }
    const t=graph(rs,s.outer,rng,s,replace);
    if(!t)return;
    prepare(t,s,rng,focus);
    const delta=cost(t)-cost(s);
    return rng()<Rooms.chance(delta,1.06*temperature)?{op,t,delta}:null;
  }
  function furniture(s,r,rng,{temperature=1,inhabit=.18,drafts=5}={}){
    const prev=s.life.get(r),c=Life.context(r,s.sides.get(r));
    let list=prev.list.slice(),role=prev.role,op;
    const k=rng();
    if(!list.length||k<inhabit){
      const neighbors=s.neighbors.get(r).map(n=>s.life.get(n).role);
      const draft=Life.furnish(c,neighbors,rng,drafts);
      op="inhabit";list=draft.list;role=draft.role;
    }else{
      const i=Math.floor(rng()*list.length),o=list[i];
      if(k<inhabit+(1-inhabit)*(.34/.82)){
        // Even with unchanged furniture the evidence of use can change.
        op="trace";list[i]={...o,seed:rng()*1e8|0,on:rng()<.46};
      }else{
        list.splice(i,1);
        const kind=rng()<.69?o.kind:pick(Life.roles[role],rng);
        let found=false;
        for(let j=0;j<10;j++){
          const q=Life.pose(c,list,kind,rng);
          if(Life.fits(c,list,q)&&Life.routes(c,list.concat(q))){
            list.push(q);found=true;break;
          }
        }
        if(!found)return;
        op="move";
      }
    }
    const score=Life.score(c,list,role);
    const delta=score.total-prev.score.total;
    if(rng()>=Rooms.chance(delta,.83*temperature))return;
    const t={...s,life:new Map(s.life)};
    t.life.set(r,{list,role,score});
    return {t,op,delta};
  }
  const all=s=>s.rs.concat(s.walls,...Array.from(s.life.values(),d=>d.list));
  function diff(s,t){
    const a=new Set(all(s)),b=new Set(all(t));
    return {gone:[...a].filter(v=>!b.has(v)),born:[...b].filter(v=>!a.has(v))};
  }
  function roll(s,focus,rng){
    let next=s,added=0,forgot=0;
    for(const a of [0,1])for(const sign of [1,-1])for(;;){
      const edit=frontier(next,a,sign,focus[a],rng);
      if(!edit)break;
      const t=graph(edit.rs,edit.outer,rng,next);
      if(!t)throw Error("Lost a frontier connection");
      forgot+=next.rs.filter(r=>!t.sides.has(r)).length;
      added+=t.rs.filter(r=>!next.sides.has(r)).length;
      next=prepare(t,next,rng,focus);
    }
    return {next,added,forgot};
  }
  function start(seed){
    const rng=Rooms.random(seed);
    let s;
    do{
      const {rs,outer}=seedPlan(rng);s=graph(rs,outer,rng);
    }while(!s);
    prepare(s,null,rng,[0,0]);
    let best=-Infinity,eye;
    for(const r of s.rs)for(const d of s.sides.get(r)){
      if(!d.door||d.a!==1||r[1]!==d.p)continue;
      const x=(d.door.lo+d.door.hi)/2;
      for(let gap=1.32;gap<Math.min(4,r[3]-r[1]-.65);gap+=.32){
        const z=d.p+gap;
        if(s.life.get(r).list.some(o=>Life.gap(x,z,o.box)<.54))break;
        const score=d.door.hi-d.door.lo+.34*gap-.31*Math.hypot(x,z);
        if(score>best){eye=[x,z];best=score;}
      }
    }
    if(!eye)eye=Life.context(s.rs[0],s.sides.get(s.rs[0])).exits[0];
    return {s:roll(s,eye,rng).next,rng,eye};
  }
  return {start,roll,structure,furniture,life:Life,center,all,diff,key,MIN,MAX,FAR,pick,segments};
})();
