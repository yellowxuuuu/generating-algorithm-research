"use strict";
// Generate three reachable supports, using the same clearance solver as
// ordinary furniture. Only the supports and the shared door are protected.
const Migration=(()=>{
  const T=THREE;
  function point(v,u,y,z){
    const [x,d]=Rooms.point(v.a,(z-v.d/2)*v.sign,u*(v.a?1:-1)*v.sign);
    return new T.Vector3(v.x+x,y,v.z+d);
  }
  function approach(v,dist=.4){
    const p=point(v,0,0,v.d+dist);return [p.x,p.z];
  }
  function layout(run){
    const rng=Rooms.random(run.seed^73163),s=run.s;
    const near=s.rs.filter(r=>Life.gap(...run.eye,r)<12);
    near.sort((a,b)=>Life.gap(...run.eye,a)-Life.gap(...run.eye,b));
    for(const r of near){
      if(Rooms.area(r)<22)continue;
      const c=Life.context(r,s.sides.get(r));
      let target;
      for(let t=0;t<18;t++){
        const room=Life.draft(c,"study",rng);
        const desk=room.list.find(o=>o.kind==="desk"),shelf=room.list.find(o=>o.kind==="shelf");
        if(!desk||!shelf||Math.hypot(desk.x-shelf.x,desk.z-shelf.z)<1.68)continue;
        // A shallow arc of empty floor in front of the writing desk.
        let dist=.36;
        for(let d=.42;d<=1.57;d+=.08){
          const [x,z]=approach(desk,d),q=Life.expand(r,-.51);
          if(x<q[0]||z<q[1]||x>q[2]||z>q[3]||room.list.some(o=>Life.gap(x,z,o.box)<.365))break;
          dist=d;
        }
        const rank=dist+.08*room.list.length-.056*room.score.total+(c.views.length?.2:0);
        if(!target||rank>target.rank)target={room,desk,shelf,rank,dist};
      }
      if(!target||target.dist<.82)continue;
      for(const other of s.neighbors.get(r)){
        const door=s.sides.get(r).find(e=>e.door&&s.sides.get(other).includes(e));
        const next=Life.context(other,s.sides.get(other));
        const choice=Array.from({length:8},()=>Life.draft(next,"dining",rng))
          .filter(t=>t.list.some(o=>o.kind==="chest")).sort((a,b)=>a.score.total-b.score.total)[0];
        if(!choice)continue;
        const {room,desk,shelf,dist}=target,chest=choice.list.find(o=>o.kind==="chest");
        s.life.set(r,room);s.life.set(other,choice);
        const sites=[desk,shelf,chest],rooms=[r,r,other];
        run.anchors=new Set([...sites,r,other,door]);
        run.eye=approach(desk,dist);
        run.stream(...run.eye);run.solids=Veil.solids(run.s);
        const points=[point(desk,0,1.24,.52),point(shelf,0,1.174,.415),point(chest,0,1.154,.31)];
        return {sites,rooms,door,points};
      }
    }
    throw Error("Unable to place the three perches");
  }
  // Find the next door by BFS. Build a string of floor points up to it
  // from the exact traversable cells, simplifying only collision-free spans.
  function route(run,p,to,site){
    const s=run.s,r=s.rs.find(q=>Life.gap(p.x,p.z,q)===0);
    if(!r||!s.neighbors.has(to))return [];
    let door;
    if(r!==to){
      const q=[to],prev=new Map([[to,null]]);
      for(const a of q){
        if(a===r)break;
        for(const b of s.neighbors.get(a))if(!prev.has(b)){q.push(b);prev.set(b,a);}
      }
      if(!prev.has(r))return [];
      door=s.sides.get(r).find(e=>e.door&&s.sides.get(prev.get(r)).includes(e));
    }
    const walls=s.sides.get(r),c=Life.context(r,walls),list=s.life.get(r).list;
    const m=Life.routes(c,list,true);
    const dest=door?c.exits[walls.filter(e=>e.door).indexOf(door)]:approach(site,.37);
    const out=[new T.Vector3(p.x,.14,p.z)];
    if(!m||!dest)return out;
    const cells=[];
    for(let i=0;i<m.free.length;i++)if(m.free[i]===2){
      const a=i%m.w,b=Math.floor(i/m.w);
      cells.push([(m.xs[a]+m.xs[a+1])/2,(m.ys[b]+m.ys[b+1])/2]);
    }
    const clear=(a,b)=>{
      const N=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.064);
      for(let j=1;j<N;j++){
        const x=a.x+(b.x-a.x)*j/N,z=a.z+(b.z-a.z)*j/N;
        if(list.some(v=>Life.gap(x,z,v.box)<.255))return false;
      }
      return true;
    };
    cells.sort((a,b)=>Math.hypot(a[0]-p.x,a[1]-p.z)-Math.hypot(b[0]-p.x,b[1]-p.z));
    const first=cells.find(([x,z])=>clear(p,{x,z}))||cells[0];
    const a=m.path(first),b=m.path(dest);
    while(a.length>1&&b.length>1&&a.at(-2)[0]===b.at(-2)[0]&&a.at(-2)[1]===b.at(-2)[1]){a.pop();b.pop();}
    const chain=a.concat(b.reverse()).map(([x,z])=>new T.Vector3(x,.14,z));
    for(let j=0;j<chain.length;j++){
      if(j+1===chain.length||!clear(out.at(-1),chain[j+1]))out.push(chain[j]);
    }
    if(door){
      const [x,z]=Rooms.point(door.a,door.p,(door.door.lo+door.door.hi)*.5);
      out.push(new T.Vector3(2*x-dest[0],.14,2*z-dest[1]));
    }
    return out;
  }
  return {layout,point,approach,route};
})();
