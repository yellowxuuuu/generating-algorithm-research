// node afterglance/home/check.cjs
const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm");
const read=f=>fs.readFileSync(__dirname+"/"+f+".js","utf8");
const files=["../rooms/plan","../rooms/build","life","space","veil","run","light","build","view","game"];
const {T,R,H,L,V,S,B,M,W}=new Function("THREE",files.map(read).join("\n")+
  ";return {T:THREE,R:Rooms,H:Home,L:Life,V:Veil,S:Household,B:Dwelling,M:homeFinish,W:Manifold}")
  (vm.runInNewContext(read("../vendor/three.r170.min")+";THREE"));
function verify(s){
  const visited=new Set([s.rs[0]]);
  for(const r of visited)for(const q of s.neighbors.get(r))visited.add(q);
  assert.equal(visited.size,s.rs.length);
  assert(Math.abs(s.rs.reduce((v,r)=>v+R.area(r),0)-R.area(s.outer))<1e-5);
  for(const [i,r] of s.rs.entries()){
    for(let a=0;a<2;a++){
      const w=r[a+2]-r[a];assert(w>3.89999&&w<8.65001,w);
      assert(s.outer[a]<=r[a]&&s.outer[a+2]>=r[a+2]);
    }
    for(let j=0;j<i;j++)assert(!L.touches(r,s.rs[j]),"overlapping rooms");
    const c=L.context(r,s.sides.get(r)),v=s.life.get(r);
    assert(L.routes(c,v.list),"blocked doorway");
    v.list.forEach((o,k)=>assert(L.fits(c,v.list.slice(0,k),o)));
  }
}
// Drive the same collision disc used in first person through a sequence of
// real doors. P locks stochastic edits only; streaming stays live throughout.
function longWalk(){
  const w=new S(62);
  let r=w.s.rs.find(r=>L.gap(...w.eye,r)===0);
  const [x,z]=L.context(r,w.s.sides.get(r)).exits[0],p={x,z};
  let count=0,total=0,peak=0,rolls=0,room=r;
  const travel=([x,z])=>{
    const len=Math.hypot(x-p.x,z-p.z);
    if(len<.0001)return;
    const steps=Math.ceil(len/.246),dx=(x-p.x)/steps,dz=(z-p.z)/steps;
    for(let k=0;k<steps;k++){
      w.move(p,dx,dz);
      const old=w.s;
      if(w.stream(p.x,p.z)){
        const diff=H.diff(old,w.s);
        for(const v of diff.gone.concat(diff.born))
          assert(L.gap(p.x,p.z,V.box(v))>H.FAR+.26,"streamed in view");
        assert(w.s.sides.has(r));rolls++;
        peak=Math.max(peak,w.s.rs.length);verify(w.s);
      }
    }
    assert(Math.hypot(x-p.x,z-p.z)<1e-5,"walk blocked at "+[x,z,p.x,p.z]);
    total+=len;
  };
  const east=p.x;
  for(const sign of [1,-1]){
    const target=sign===1?east+450:east;
    while((target-p.x)*sign>0){
      const s=w.s;
      const todo=[r],prev=new Map([[r,null]]);
      for(const a of todo)for(const b of s.neighbors.get(a))if(!prev.has(b)){prev.set(b,a);todo.push(b);}
      const rank=q=>sign*L.mid(q)[0]-.28*Math.abs(L.mid(q)[1]-z);
      let next=todo.reduce((a,b)=>rank(a)>rank(b)?a:b);
      assert(next!==r);
      while(prev.get(next)!==r)next=prev.get(next);
      const d=s.sides.get(r).find(e=>e.door&&s.sides.get(next).includes(e));
      const c=L.context(r,s.sides.get(r)),walk=L.routes(c,s.life.get(r).list,true);
      const entry=c.exits.find(a=>Math.hypot(a[0]-p.x,a[1]-p.z)<1e-5);
      assert(entry);
      const exit=c.exits[s.sides.get(r).filter(e=>e.door).indexOf(d)];
      for(const pt of walk.path(entry).concat(walk.path(exit).reverse()))travel(pt);
      const other=L.context(next,s.sides.get(next));
      travel(other.exits[s.sides.get(next).filter(e=>e.door).indexOf(d)]);
      r=next;assert(++count<1700);
    }
    if(sign===1)assert(!w.s.sides.has(room));
  }
  assert(!w.s.sides.has(room));assert(w.stats.forgot>500);
  console.log("walk", {count,metres:total.toFixed(1),peak,rolls,added:w.stats.added,forgot:w.stats.forgot});
}
function bounds(){
  const mat=M();let count=0;
  function check(v){
    const m=B.build(v,mat,62),b=V.box(v);m.geometry.computeBoundingBox();
    const {min:p,max:q}=m.geometry.boundingBox.translate(m.position);
    assert(p.x>=b[0]-.00001&&q.x<=b[2]+.00001&&p.z>=b[1]-.00001&&q.z<=b[3]+.00001&&
      p.y>=b[4]-.00001&&q.y<=b[5]+.00001,JSON.stringify([v,b,p,q]));
    m.geometry.dispose();count++;
  }
  for(const kind of Object.keys(L.size))for(let i=0;i<18;i++){
    const o=L.item(kind,-3,1,i%2,i%4<2?1:-1,R.random(i));check(o);o.on=true;check(o);
  }
  const s=new S(62).s;
  for(const v of s.rs.concat(s.walls))check(v);
  console.log("geometry bounds",count);
}
function sightChecks(){
  const g=V.lens(0,0),e={a:1,p:-2,lo:-5,hi:5};
  const o=L.item("lamp",0,-4,1,1,R.random(3));
  const check=(old,d=[])=>V.check({gone:d,born:[o]},[{g,obstacles:old.flatMap(v=>V.cores(v).map(r=>({v,faces:V.screen(g,r)})))}]);
  assert.equal(check([e]),"occluded");
  assert.equal(check([{...e,door:{lo:-.008,hi:.008}}]),"visible");
  assert.equal(check([e],[e]),"visible");
  assert.equal(check([L.item("closet",0,-2,1,1,R.random(3))]),"occluded");
  assert.equal(check([L.item("seat",0,-2,1,1,R.random(3))]),"visible");
  assert.equal(V.check({gone:[],born:[o]},[{g:V.lens(0,0,Math.PI),obstacles:[]},{g,obstacles:[]}]),"visible");
  const w=new S(62),view=V.lens(...w.eye),step=w.step(view);
  console.log("replay",step.op,step.verdict,step.change.gone.map(v=>v.kind),step.change.born.map(v=>v.kind));
  assert.equal(step.verdict,"occluded");
  const camera=new T.PerspectiveCamera(66,16/9,.04,H.FAR);camera.rotation.order="YXZ";
  const world=new W(new T.Scene(),71);
  camera.position.set(...[world.start.x,1.62,world.start.z]);
  camera.rotation.set(-.085,0,0);world.update(camera,0);
  const eye=camera.position.clone();
  world.observe(camera);camera.position.set(4,10,-3);camera.rotation.y=2;
  world.update(camera,.44);assert.equal(world.previous.x,eye.x);assert.equal(world.previous.yaw,0);
  world.observe(camera);assert(camera.position.equals(eye));
  const v=Array.from(world.meshes.keys()).find(v=>v.kind==="chest"&&L.gap(eye.x,eye.z,v.box)<2);
  const before=world.meshes.get(v).geometry.attributes.position.data.array.slice();
  world.flip(v);assert(v.on);
  const after=world.meshes.get(v).geometry.attributes.position.data.array;
  // Above the top of the cabinet, the vase and the books are unchanged.
  const high=buf=>{const out=[];for(let i=0;i<buf.length;i+=14)if(buf[i+1]>.88)out.push(...buf.slice(i,i+14));return out;};
  assert.deepEqual(high(before),high(after));assert.notEqual(before.length,after.length);
  console.log("slit, stable blockers, cabinet occlusion, observer, drawer OK");
}
function sample(){
  const stats={},kinds={};
  let a=0,b=0,n=0,first=0,last=0,items=0;
  for(let i=0;i<12;i++){
    const w=new S(i);let prev=V.lens(...w.eye);
    verify(w.s);
    for(const r of w.s.rs){
      const c=L.context(r,w.s.sides.get(r)),v=w.s.life.get(r);
      const rng=R.random(717+n);
      const drafts=Array.from({length:6},()=>L.draft(c,v.role,rng));
      const best=drafts.reduce((a,b)=>a.score.total<b.score.total?a:b);
      a+=drafts[0].score.total;b+=best.score.total;
      first+=drafts[0].score.use===0;last+=best.score.use===0;items+=best.list.length;n++;
    }
    for(let k=0;k<100;k++){
      const g=V.lens(...w.eye,i+.075*k,k%4===0?.61:16/9,.98*Math.sin(k*.15));
      const m=w.step(g,prev);prev=g;
      if(m)kinds[m.op]=(kinds[m.op]||0)+1;
      assert(!w.blocked(...w.eye));
      if(k%12===0)verify(w.s);
    }
    for(const [name,count] of Object.entries(w.stats))stats[name]=(stats[name]||0)+count;
  }
  for(const name of ["open","seal","window","move","inhabit","slide","merge","split","trace"])assert(kinds[name],name);
  assert(b<a&&last>first&&stats.occluded>50);
  console.log("six layouts", {n,first,last,raw:a/n,ranked:b/n,items:items/n},stats,kinds);
}
function tuning(){
  for(const structure of [0,1]){
    const w=new S(12),g=V.lens(...w.eye);
    Object.assign(w.settings,{structure,cover:false,inhabit:1,drafts:2,temperature:0});
    for(let i=0;i<50;i++){
      const m=w.step(g);if(!m)continue;
      assert.equal(m.verdict,"outside");assert(m.delta<=0);
      assert.equal(m.op==="inhabit",!structure);
    }
    assert(w.edits>0);verify(w.s);
  }
}
bounds();sightChecks();longWalk();sample();tuning();
