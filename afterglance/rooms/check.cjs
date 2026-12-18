// node afterglance/rooms/check.cjs
// Exercise the real Three.js mesh builder, collision controller and lens.
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const ctx=vm.createContext({performance});
for(const f of ["../vendor/three.r170.min.js","plan.js","light.js","build.js","map.js","game.js"])
  vm.runInContext(fs.readFileSync(__dirname+"/"+f,"utf8"),ctx);
const {R,T,World,MapView}=vm.runInContext("({R:Rooms,T:THREE,World:Manifold,MapView:RoomMap})",ctx);
const camera=new T.PerspectiveCamera(66,16/9,.04,48);
camera.rotation.order="YXZ";
const checked=new WeakSet();
let meshes=0,ports=0,states=0,updates=0,visible=0;
function floorplan(w){
  const s=w.chain.s,rs=s.rs,parts=R.parts(s);
  assert.equal(w.meshes.size,parts.size+1);
  assert(Math.abs(rs.reduce((a,b)=>a+R.area(b),0)-R.area(s.outer))<1e-7);
  for(const [i,a] of rs.entries()){
    assert(Math.min(a[2]-a[0],a[3]-a[1])>=2.35&&R.area(a)>=8&&R.area(a)<=88);
    for(const b of rs.slice(0,i))assert(a[2]<=b[0]||b[2]<=a[0]||a[3]<=b[1]||b[3]<=a[1],"overlap");
  }
  // Check the actual extent of EVERY new mesh, not just its nominal wall.
  for(const [key,m] of w.meshes)if(!checked.has(m)&&key!=="outer"){
    const g=m.geometry;
    g.computeBoundingBox();
    const {min,max}=g.boundingBox,r=parts.get(key).box;
    assert(min.x>=r[0]-.00001&&min.z>=r[1]-.00001&&max.x<=r[2]+.00001&&max.z<=r[3]+.00001,key+" geometry escaped");
    assert(min.y>=-.12001&&max.y<=R.height+.12001);
    for(const b of m.userData.solid)assert(b[0]>=r[0]-.00001&&b[1]>=r[1]-.00001&&b[2]<=r[2]+.00001&&b[3]<=r[3]+.00001);
    checked.add(m);meshes++;
  }
  // Derive neighbours independently and walk centre -> approach -> doorway
  // -> approach -> centre. Running move() catches furniture in the path.
  const graph=rs.map(()=>[]);
  for(const d of s.doors){
    const a=d.a,b=1-a,mid=(d.lo+d.hi)/2;
    const find=h=>rs.findIndex(r=>r[h]===d.p&&r[b]<=d.lo-.539999&&r[b+2]>=d.hi+.539999);
    const i=find(a+2),j=find(a);
    assert(i!==-1&&j!==-1&&d.hi-d.lo>=1.0299);
    const center=r=>[(r[0]+r[2])/2,(r[1]+r[3])/2];
    const [x,z]=center(rs[i]),p={x,z};
    assert(!w.blocked(x,z));
    for(const [u,v] of [R.point(a,d.p-1.01,mid),R.point(a,d.p+1.01,mid),center(rs[j])]){
      w.move(p,u-p.x,v-p.z);
      assert(Math.hypot(p.x-u,p.z-v)<1e-6,"blocked approach "+JSON.stringify({seed:w.chain.seed,d,u,v,p}));
    }
    graph[i].push(j);graph[j].push(i);ports++;
  }
  const set=new Set([0]);
  for(const i of set)graph[i].forEach(j=>set.add(j));
  assert.equal(set.size,rs.length);
  assert.equal(w.blocked(camera.position.x,camera.position.z),false);
  states++;
}
function lens(){
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  return new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
}
function snapshot(w,frustum){
  const bytes=[];
  for(const [key,m] of [...w.meshes].sort(([a],[b])=>a<b?-1:1)){
    const g=m.geometry,v=g.attributes.position,ix=g.index.array,buf=v.data.array;
    const points=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
    for(let i=0;i<ix.length;i+=3){
      points.forEach((p,k)=>p.fromBufferAttribute(v,ix[i+k]));
      if(frustum.planes.some(plane=>points.every(p=>plane.distanceToPoint(p)<0)))continue;
      for(let j=0;j<3;j++)for(let k=0;k<14;k++)bytes.push(buf[ix[i+j]*14+k]);
    }
  }
  return Buffer.from(new Float32Array(bytes).buffer);
}
function start(seed){
  const w=new World(new T.Scene(),seed);
  camera.rotation.set(.064,0,0);
  camera.aspect=16/9;camera.fov=66;camera.position.set(w.start.x,1.62,w.start.z);
  floorplan(w);
  return w;
}
const reference=start(389),front=lens(),before=snapshot(reference,front);
camera.rotation.y=Math.PI;
const behind=lens(),rear=snapshot(reference,behind);
camera.rotation.y=0;
const sequence=[];
for(let i=0;i<88;i++){
  const old=reference.chain.s;
  reference.update(camera,.0435);
  if(reference.chain.s!==old){
    const s=reference.chain.s;
    sequence.push([reference.chain.tries,s.rs.length,s.doors.length]);
    assert(before.equals(snapshot(reference,front)));
    floorplan(reference);
  }
}
assert(!rear.equals(snapshot(reference,behind)));
assert.equal(reference.chain.accepted,8);
assert.equal(reference.chain.tries,26);
assert.equal(before.length/168,13459);
assert.deepEqual(sequence[3],[13,21,28]);
assert.deepEqual(sequence[7],[26,22,29]);
console.log("Seed 389:",before.length/168,"protected front triangles, [attempt, rooms, doors]",sequence);
function verifyView(w,old,views){
  // Disposed meshes keep their CPU buffers. Surviving batches are immutable.
  for(const f of views)for(const group of [old,w.meshes])for(const [key,m] of group){
    const other=group===old?w.meshes:old;
    const g=m.geometry;
    if(other.get(key)===m){
      if(f.intersectsObject(m))visible++;
    }else{
      if(!g.boundingBox)g.computeBoundingBox();
      assert(!f.intersectsBox(g.boundingBox),"a retired or incoming mesh touched one of the two frusta");
    }
  }
}
for(let seed=0;seed<12;seed++){
  const w=start(seed);
  let last;
  for(let j=0;j<40;j++){
    const old=new Map(w.meshes),angle=seed*1.7+j*1.178;
    camera.position.y=1.62+.019*Math.sin(j);
    camera.rotation.set([.064,-.35,1.45,-1.39,.12,-.11][j%6],angle,0);
    camera.aspect=[16/9,.5625,1,2.37][j%4];camera.fov=camera.aspect<1?78:66;
    w.move(camera.position,-Math.sin(angle)*1.17,-Math.cos(angle)*1.17);
    const f=lens(),s=w.chain.s;
    w.update(camera,.471);
    verifyView(w,old,last?[f,last]:[f]);
    if(w.chain.s!==s){floorplan(w);updates++;}
    last=f;
  }
}
console.log({states,ports,meshes,updates,visible});
assert.deepEqual([states,ports],[449,11739]);
assert(updates>160);
// Same legal starting plan, camera and attempt budget for each temperature.
// Include rejected proposals in the budget. Different decisions naturally
// lead to different proposal trajectories, even at the same starting seed.
const summarize=t=>{
  const totals={accepted:0,uphill:0,energy:0,dead:0,hops:0,structural:0};
  const kinds={},reject={};
  for(let i=0;i<32;i++){
    const c=new R.Chain(i),g=R.sight(c.start.x,c.start.z);
    c.t=t;
    for(let k=0;k<240;k++){
      const move=c.try([g,g]);
      if(move.reason){reject[move.reason]=(reject[move.reason]||0)+1;continue;}
      kinds[move.op]=(kinds[move.op]||0)+1;
      totals.accepted++;
      if(move.delta>0)totals.uphill++;
      if(["slide","pivot","split","merge"].includes(move.op))totals.structural++;
      assert(move.u<move.prob);
      const ink=MapView.changes(move.change);
      assert(ink.removed.length||ink.added.length);
    }
    totals.energy+=c.s.energy/32;totals.dead+=c.s.dead/32;totals.hops+=c.s.hops/32;
  }
  console.log({t,totals,kinds,reject});
  return {totals,kinds,reject};
};
const greedy=summarize(0),live=summarize(R.temperature),hard=summarize(Infinity);
assert.equal(greedy.totals.uphill,0);
assert(live.totals.uphill>0);
for(const k of R.kinds)assert(live.kinds[k]>0,k);
assert(live.totals.energy<hard.totals.energy);
assert(live.reject.sight&&live.reject.feet&&live.reject.jamb&&live.reject.island);
// Numbers printed in the offline article.
function table({totals:s}){
  return [s.accepted,s.dead.toFixed(2),s.hops.toFixed(2),s.energy.toFixed(2)];
}
assert.deepEqual(table(greedy),[493,"0.56","3.58","15.00"]);
assert.deepEqual(table(live),[1317,"0.97","3.64","16.61"]);
assert.deepEqual(table(hard),[1710,"1.44","3.33","26.05"]);
assert.deepEqual([live.totals.uphill,live.kinds.door,live.kinds.pivot],[631,727,7]);
