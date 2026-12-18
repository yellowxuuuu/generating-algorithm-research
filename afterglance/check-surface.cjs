// node afterglance/check-surface.cjs
// No GL approximation of the observation mask: compare the actual draw
// buffers for every triangle not wholly beyond one of the six clip planes.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const ctx=vm.createContext({console});
const load=name=>vm.runInContext(fs.readFileSync(path.join(__dirname,name),'utf8'),ctx,{filename:name});
for(const name of ['vendor/three.r170.min.js','field.js','surface.js'])load(name);
const T=ctx.THREE;
ctx.Stone={material:()=>new T.MeshBasicMaterial({side:T.DoubleSide})};
const World=vm.runInContext('Manifold',ctx);
const {step:H,levels:Y,offset}=World.metrics;
const scene=new T.Scene(),world=new World(scene,0x2dc5af);
const cam=new T.PerspectiveCamera(66,16/9,.04,26);
cam.rotation.order='YXZ';
const p=cam.position;
p.set(0,world.ground+1.62,0);
function frustum(){
  cam.updateMatrixWorld();
  return new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
}

let compared=0;
function snapshot(view){
  const planes=view.planes.map(p=>[p.normal.x,p.normal.y,p.normal.z,p.constant]);
  return world.tiles.map(tile=>{
    const v=tile.points.array,f=tile.index.array,size=tile.mesh.geometry.drawRange.count;
    const mask=new Uint8Array(tile.vertices);
    for(let i=0;i<mask.length;i++){
      const t=i*7,x=v[t],y=v[t+1],z=v[t+2];
      if(!(Number.isFinite(x+y+z+v[t+3]+v[t+4]+v[t+5]+v[t+6])))throw Error('non-finite vertex');
      let bits=0;
      for(let j=0;j<6;j++){
        const q=planes[j];
        if(x*q[0]+y*q[1]+z*q[2]+q[3]<0)bits|=1<<j;
      }
      mask[i]=bits;
    }
    // Indices can legitimately be renumbered when a hidden portion of
    // this upload range changes. Compare all 21 floats in draw order.
    const data=new Float32Array(size*7);
    let length=0;
    for(let i=0;i<size;i+=3){
      if(mask[f[i]]&mask[f[i+1]]&mask[f[i+2]])continue;
      for(let k=i;k<i+3;k++){
        const base=f[k]*7;
        if(base>=mask.length*7)throw Error('invalid vertex index');
        for(let n=0;n<7;n++)data[length++]=v[base+n];
      }
    }
    return Buffer.from(data.buffer,0,length*4);
  });
}
function same(before,after){
  for(let i=0;i<before.length;i++){
    assert(before[i].equals(after[i]),'observed triangle changed in range '+i);
    compared+=before[i].length/84;
  }
}
let split=false,changes=0;
const ground=world.ground;
for(const [aspect,yaw,pitch] of [[1.777,0,0],[.57,2.83,-.84],[3.55,1.7,1.22],[1,-.72,.11]]){
  cam.aspect=aspect;
  cam.updateProjectionMatrix();cam.rotation.set(pitch,yaw,0);
  const view=frustum(),before=snapshot(view);
  const oldCounts=world.tiles.map(t=>t.mesh.geometry.drawRange.count);
  for(let i=0;i<44;i++)world.update(cam,.051);
  same(before,snapshot(view));
  for(const [i,t] of world.tiles.entries()){
    const size=t.mesh.geometry.drawRange.count;
    if(size!==oldCounts[i]){
      changes++;
      if(before[i].length>0)split=true;
    }
  }
  const old=view,previous=snapshot(old);
  cam.rotation.y+=Math.PI;
  const next=frustum(),visible=snapshot(next);
  world.update(cam,.052);
  same(previous,snapshot(old));
  same(visible,snapshot(next));
  assert.equal(world.foot(0,0,ground),ground);
}
assert(split&&changes>60,'a partly visible batch should change outside the frustum');
console.log('Identical observed triangle records:',compared,'topology changes by upload range:',changes);

// Directly over the player's head and beneath their feet, samples share
// X,Z. Looking down frees the former but leaves the latter completely fixed.
cam.rotation.set(-1.38,0,0);
world.update(cam,.051);world.update(cam,.051);
const k=offset(-world.ox,-world.oz);
const old=world.field.slice(k,k+Y);
world.stroke(p,p.x,5,p.z,4,9,.95);
assert.deepEqual(world.field.slice(k,k+16),old.slice(0,16));
assert.notDeepEqual(world.field.slice(k+26,k+Y),old.slice(26));
assert.equal(world.foot(0,0,ground),ground);
console.log('Independent heights in one column and stable footing passed.');

// Compare a rendering ray and the ground sampler across boundaries, with
// the rolling buffer moving through all four signs of X and Z.
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
for(const dir of [[1,0],[0,1],[-1,-1],[0,-1],[-1,0],[1,1]]){
  for(let j=0;j<6;j++){
    p.x+=dir[0]*4;p.z+=dir[1]*4;
    const g=world.foot(p.x+.017,p.z+.023,0,1.35);
    world.stream(p);
    assert.equal(world.foot(p.x+.017,p.z+.023,0,1.35),g,'scroll displaced an existing surface');
    if(!Number.isFinite(g))continue;
    ray.set(new T.Vector3(p.x+.017,g+.126,p.z+.023),down);
    const hits=ray.intersectObjects(scene.children,false);
    assert(hits.some(hit=>Math.abs(hit.point.y-g)<.0003),'collision and drawn mesh differ');
  }
}
console.log('Rolling volume and mesh collision passed.');

for(let i=0;i<7;i++){
  const map=new World(new T.Scene(),(i*2654435761+873)>>>0);
  const point=new T.Vector3();
  assert(Number.isFinite(map.ground));
  for(let j=0;j<212;j++){
    map.move(point,0,-.056);
    point.y=map.ground+1.62;
    assert(map.density(point.x,point.y,point.z)>.1,'entered solid');
    map.stream(point);
  }
  assert(point.z< -1.4,'inaccessible spawn');
}
const page=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const scripts=Array.from(page.matchAll(/script src="([^"]+)"/g),m=>m[1]);
assert.deepEqual(scripts,['vendor/three.r170.min.js','field.js','surface.js','stone.js','walk.js']);
console.log('Spawn, motion and isolated map-only entry passed.');
