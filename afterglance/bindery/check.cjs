// Run with node afterglance/bindery/check.cjs, no GL context required.
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const ctx=vm.createContext({performance});
for(const f of ["../vendor/three.r170.min.js","../field.js","plan.js","cut.js"])
  vm.runInContext(fs.readFileSync(__dirname+"/"+f,"utf8"),ctx);
const {Plan,World,T}=vm.runInContext("({Plan,World:Manifold,T:THREE})",ctx);
ctx.Paper={material:()=>new T.MeshBasicMaterial()};
const {solid,cameraPlanes}=World.geometry;
const world=new World(new T.Scene(),0xdec0);
const camera=new T.PerspectiveCamera(66,16/9,.04,26);
camera.rotation.order="YXZ";camera.rotation.x=.064;camera.position.set(0,1.62,0);

// Compare every submitted vertex attribute in triangle order. Conservative
// frustum test includes even occluded triangles inside the camera pyramid.
function snapshot(planes){
  const buf=world.buf.array,limit=world.mesh.geometry.drawRange.count*10;
  const out=new Float32Array(limit);
  let count=0;
  const outside=(p,i)=>p.normal.x*buf[i]+p.normal.y*buf[i+1]+p.normal.z*buf[i+2]+p.constant<0;
  outer:for(let i=0;i<limit;i+=30){
    for(const p of planes)if(outside(p,i)&&outside(p,i+10)&&outside(p,i+20))continue outer;
    for(let j=i;j<i+30;j++)out[count++]=buf[j];
  }
  return Buffer.from(out.buffer,0,count*4);
}
let checked=0;
const same=(before,planes)=>{
  assert.ok(before.equals(snapshot(planes)),"Visible triangle changed");
  checked+=before.length/120;
};
const front=cameraPlanes(camera),record=snapshot(front);
camera.rotation.y=Math.PI;
const rear=cameraPlanes(camera),old=snapshot(rear);
camera.rotation.y=0;
for(let i=0;i<44;i++){
  world.update(camera,.051,Infinity);
  if(i===10){
    const {passage,seed}=world.last;
    assert.equal(seed,1957740733);
    assert.equal(passage.width.toFixed(2),"1.36");
    assert.equal(passage.length,4.35);
    for(let z=1.42;z<5.65;z+=.04)for(let x=-.65;x<.66;x+=.1)
      assert(!world.blocked(x,z,0),"passage obstructed");
  }
}
assert.equal(world.edits,3);same(record,front);
assert(!old.equals(snapshot(rear)));
console.log("Reference scene:",record.length/120,"unchanged front triangles,",world.edits,"cuts,",world.mesh.geometry.drawRange.count/3,"triangles after.");
// Move the camera while a draft is in flight. No publication on a stale cut.
world.update(camera,2,0);assert(world.job);
camera.rotation.y=Math.PI;
world.update(camera,0,Infinity);
assert.equal(world.edits,3);assert(!world.job);same(record,front);
for(let i=0;i<16;i++){
  camera.rotation.set([.2,-1.23,1.14,.42][i%4],i*1.47,0);
  camera.aspect=[.6,1.91,3.4,1][i%4];camera.updateProjectionMatrix();
  world.update(camera,0,Infinity);
  const view=cameraPlanes(camera),before=snapshot(view);
  const prior=world.edits;
  world.update(camera,1,Infinity);
  assert.equal(world.edits,prior+1);same(before,view);
  for(const b of world.bodies){
    assert.ok(b.faces.length>=4);
    for(const face of b.faces)for(const v of face.loop){
      assert(v.length()<Plan.radius);
      assert(Math.abs(v.dot(face.n)+face.d)<1e-5);
    }
  }
  assert(!world.blocked(0,0,.014));
}
console.log("Passed",checked,"protected triangle records, stale draft and swept passage.");

function climb(seed,fix){
  const boxes=Plan.edition(seed,true,undefined,fix);
  const map=Object.create(World.prototype);
  map.fixed=Plan.shell().map(solid);map.bodies=boxes.map(solid);
  map.mesh=new T.Mesh();map.ground=0;
  map.refresh();
  const t=boxes.filter(b=>b.kind===Plan.finish.wood&&b.h===.037);
  const {x,z,c,s}=t[0],guide=x*c+z*s,p=new T.Vector3();
  for(let j=0;j<54;j++)map.move(p,c*guide/54,s*guide/54);
  const distance=Math.hypot(t[17].x,t[17].z)+.45;
  for(let j=0;j<Math.ceil(distance/.04);j++)map.move(p,.04*s,-.04*c);
  return +map.ground.toFixed(3);
}
assert.equal(climb(50470,false),1.05);
for(const seed of [0xdec0,...Array.from({length:8},(_,i)=>(i+1)*7210)])
  assert.equal(climb(seed,true),3.15,"stair blocked for "+seed);
console.log("Reproduced 1.05 m obstruction. Nine initial stairs reach 3.15 m.");
