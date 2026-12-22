"use strict";
// Conservative certificates for every retired AND incoming bounding box.
// A blocker must be present in both geometries. A missed cull costs an edit;
// edge rays, peeking around door frames and subpixel gaps remain protected.
const Veil=(()=>{
  const {point,bounds,clamp}=Rooms;
  const heights={sofa:1.28,seat:1.26,bed:1.48,shelf:2.25,desk:1.65,closet:2.42,
    chest:1.53,tea:1.08,night:1.32,rack:1.96,fern:1.9,lamp:2.24,sink:2.31,range:2.36,dine:1.38,cart:1.51};
  const wrap=(r,y,h)=>[...r,y,h];
  function box(v){
    if(v.volume)return v.volume;
    if(v.kind)return wrap(Life.expand(v.box,.046),0,heights[v.kind]);
    if(v.a!==undefined)return wrap(bounds(v.a,v.p,v.lo-.04,v.hi+.04,.159),0,3.26);
    return wrap(v,-.12,3.38);
  }
  function wallCores(e,collide=false){
    const {door:d,lo,hi,a,p}=e;
    const spans=d?[[lo,d.lo],[d.hi,hi]]:[[lo,hi]];
    return spans.map(([l,h])=>wrap(bounds(a,p,l,h,collide?.148:.074),0,3.26));
  }
  // These are inner boxes inside opaque timber, not item envelopes. Empty
  // shelving and space between table legs never act as occluders.
  function body(o){
    const {kind,a,sign,w,d,x,z}=o;
    const slab=(near,far,y,h)=>{
      const p=(a?z:x)+sign*((near+far)*.5-d/2),t=a?x:z;
      return wrap(bounds(a,p,t-w/2+.025,t+w/2-.025,(far-near)*.5),y,h);
    };
    if(kind==="shelf"||kind==="closet")return slab(.019,.055,.11,kind==="shelf"?2.06:2.21);
    if(kind==="sofa"||kind==="seat")return slab(.025,.147,.34,.88);
    if(kind==="bed")return slab(.018,.083,.19,1.02);
    if(kind==="chest"||kind==="night")return slab(.024,.11,.18,kind==="chest"?.78:.54);
    return null;
  }
  function cores(v){
    if(v.kind){const c=body(v);return c?[c]:[];}
    return v.a!==undefined?wallCores(v):[];
  }
  function screen(g,b){
    const planes=[];
    for(let a=0;a<2;a++){
      const b0=a?g.z:g.x,u=a?g.x:g.z;
      const sign=b0<b[a]?1:b0>b[a+2]?-1:0;
      if(!sign)continue;
      const depth=sign*(b[a+(sign>0?0:2)]-b0)+.002;
      if(depth<=.012||depth>Home.FAR)continue;
      planes.push({a,b0,u,sign,depth,lo:(b[1-a]+.009-u)/depth,hi:(b[3-a]-.009-u)/depth,
        low:(b[4]+.012-g.y)/depth,high:(b[5]-.012-g.y)/depth});
    }
    return planes;
  }
  function behind(g,r,f){
    // Project the extrema of the entire prism onto a single solid face.
    // Cross multiplication avoids unstable divisions at shallow angles.
    const {a,sign,b0,u,depth,lo,hi,low,high}=f;
    const near=sign*(r[a+(sign<0?2:0)]-b0),far=sign*(r[a+(sign<0?0:2)]-b0);
    return near>depth+.003&&r[1-a]-u>lo*(lo>0?far:near)&&r[3-a]-u<hi*(hi>0?near:far)&&
      r[4]-g.y>low*(low>0?far:near)&&r[5]-g.y<high*(high>0?near:far);
  }
  const lens=(x,z,yaw=0,aspect=16/9,pitch=-.085,fov=66,y=1.62)=>
    ({...Rooms.sight(x,z,yaw,aspect,pitch,fov,y),aspect,pitch,fov,y});
  function test(g,r,faces,level=0){
    if(!Rooms.seen(r,g)||Life.gap(g.x,g.z,r)>Home.FAR+.19)return 1;
    if(faces.some(f=>behind(g,r,f)))return 2;
    if(level>=4)return 0;
    // Subdivide a long span to combine different occluders; all pieces
    // must carry a proof. A single ambiguous sliver vetoes the whole edit.
    const a=r[2]-r[0]>r[3]-r[1]?0:1;
    if(r[a+2]-r[a]<.22)return 0;
    const l=r.slice(),h=r.slice();
    l[a+2]=h[a]=(r[a]+r[a+2])*.5;
    const left=test(g,l,faces,level+1);if(!left)return 0;
    const right=test(g,h,faces,level+1);
    return right?Math.max(left,right):0;
  }
  function check(change,views){
    const boxes=change.gone.concat(change.born).map(box);
    let hidden=false;
    for(const {g,obstacles} of views){
      let faces=null;
      for(const r of boxes){
        if(Life.gap(g.x,g.z,r)<.83)return "feet";
        if(!Rooms.seen(r,g)||Life.gap(g.x,g.z,r)>Home.FAR+.19)continue;
        if(!faces)faces=obstacles.filter(o=>!change.gone.includes(o.v)).flatMap(o=>o.faces);
        const reason=test(g,r,faces);
        if(!reason)return "visible";
        if(reason===2)hidden=true;
      }
    }
    return hidden?"occluded":"outside";
  }
  function view(s,g){
    const obstacles=[];
    for(const v of Home.all(s))for(const r of cores(v)){
      if(Rooms.seen(r,g)&&Life.gap(g.x,g.z,r)<Home.FAR)obstacles.push({v,faces:screen(g,r)});
    }
    return {g,obstacles};
  }
  const solids=s=>s.walls.flatMap(e=>wallCores(e,true)).concat(...Array.from(s.life.values(),d=>d.list.map(o=>o.box)));
  return {lens,view,check,box,body,wallCores,cores,solids,screen,behind,test};
})();
