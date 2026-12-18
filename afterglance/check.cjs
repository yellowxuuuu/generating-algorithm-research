// Run with: node afterglance/check.cjs
// No browser or installation required. Exercise the real geometry and frusta
// with deterministic input. The GPU and painted texture pixels are not needed.
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
let seed=911;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const sandbox=vm.createContext({console,Math:Object.assign(Object.create(Math),{random})});
function load(file){vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),sandbox,{filename:file});}
load('vendor/three.r170.min.js');
const T=sandbox.THREE;
const tex=()=>new T.Texture();
sandbox.Art={random,halo:tex(),shadow:tex(),stone:tex(),runner:tex(),rug:tex(),views:Array.from({length:4},tex)};
for(const file of ['atelier.js','interior.js','world.js','relics.js','puzzles.js','architecture.js','drift.js'])load(file);
const Museum=vm.runInContext('NightMuseum',sandbox);
const world=new Museum(new T.Scene()),camera=new T.PerspectiveCamera(66,16/9,.035,48);
camera.rotation.order='YXZ';
const changes={};
let last;
function frame(locked=-1){
  camera.updateMatrixWorld();
  const frustum=new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const before=world.slots.map(s=>s.index);
  world.update(camera,1/60,locked);
  world.slots.forEach((s,i)=>{
    if(before[i]===s.index)return;
    assert(!frustum.intersectsBox(s.bounds),'changed visible '+s.type);
    assert(!last?.intersectsBox(s.bounds),'changed last frame '+s.type);
    const dx=Math.max(0,camera.position.x-s.bounds.max.x,s.bounds.min.x-camera.position.x);
    const dz=Math.max(0,camera.position.z-s.bounds.max.z,s.bounds.min.z-camera.position.z);
    assert(Math.hypot(dx,dz)>1.35,'nearby change');
    changes[s.type]=(changes[s.type]||0)+1;
  });
  assert(world.gates.filter(g=>!g.index).length>=2);
  if(locked>0)assert.equal(world.gates[locked-1].index,0);
  last=frustum;
}
for(const s of world.slots) {
  assert(!s.bounds.isEmpty());
  for(const alt of s.variants)assert(s.bounds.containsBox(new T.Box3().setFromObject(alt,true)));
}
camera.position.set(0,1.62,4.17);
for(let i=0;i<720;i++)frame();
assert(changes.alcove>5&&changes.wall>5,'unseen areas should change repeatedly while standing still');
for(const aspect of [9/16,1,16/9,32/9]){
  camera.aspect=aspect;camera.updateProjectionMatrix();
  for(let t=0;t<1440;t++){
    const a=t/60;
    camera.position.set(2.87*Math.sin(a),1.62,2.87*Math.cos(a));
    camera.rotation.set(1.24*Math.sin(a*1.93),a*2.9+(t%240<46?Math.PI:0),0);
    frame();
  }
}
assert(changes.gate>10&&changes.panel>10);
for(let i=0;i<4;i++){
  const axis=world.centers[i+1].clone().multiplyScalar(.1);
  const right=new T.Vector3(-axis.z,0,axis.x);
  const p=camera.position;
  function origin() { p.copy(right).multiplyScalar(1.57);p.y=1.62; }
  function advance(n) {world.move(p,axis.x*n,axis.z*n);}
  origin();
  world.change(world.gates[i],1);
  for(let j=0;j<150;j++) advance(.052);
  assert(p.dot(axis)>3.5&&p.dot(axis)<4.2,'closed passage');
  world.change(world.gates[i],0);
  camera.lookAt(world.centers[i+1]);
  for(let j=0;j<290;j++){
    advance(.052);
    frame(i+1);
  }
  assert(p.dot(axis)>13.6&&p.dot(axis)<14.2,'outer wall');
  for(let j=0;j<720;j++)frame();
  assert.equal(world.gates[i].index,0,'wing exit was blocked');
  for(let j=0;j<236;j++){advance(-.052);frame();}
  assert(p.dot(axis)<2,'backward exit');
}
console.log('Visibility, rotations, clearance, gate changes, four return paths passed.',changes);


// Script both correct and deliberately incorrect plays, using real room axes,
// gaze cones, anti-pop margins, puzzle models and visibility checks.
const Almanac=vm.runInContext('Almanac',sandbox);
function play(aspect){
  const w=new Museum(new T.Scene()),game=new Almanac(w,()=>{});
  const cam=new T.PerspectiveCamera(aspect<1?78:66,aspect,.035,48);
  const [hub,garden,hare,mirror,gravity]=game.wings;
  const move=(i,x,z)=>cam.position.copy(game.point(i,x,1.62,z));
  const mutate=w.change.bind(w);
  let previous,view;
  w.change=(slot,index)=>{
    assert(!view.intersectsBox(slot.bounds),'visible '+slot.type);
    assert(!previous?.intersectsBox(slot.bounds),'recently visible '+slot.type);
    mutate(slot,index);
  };
  function step(){
    previous=view;
    cam.updateMatrixWorld();
    view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    w.update(cam,1/60);
    const before=game.rabbit.position.clone();
    game.update(cam,1/60);
    if(!before.equals(game.rabbit.position)){
      assert(!view.intersectsBox(game.oldBox)&&!previous.intersectsBox(game.oldBox));
      assert(before.distanceTo(game.rabbit.position)<.045,'hare teleported');
      assert(game.rabbit.position.length()>1.29,'rabbit inside pedestal');
    }
    assert(w.gates.filter(g=>g.index===0).length>=2);
  }
  function look(i,x,y,z,n=25){
    cam.lookAt(game.point(i,x,y,z));
    for(let j=0;j<n;j++)step();
  }
  function collect(i){
    move(i,0,1.34);look(i,0,1.66,0,46);
    assert(game.wings[i].collected,'uncollected: '+i);
  }
  move(0,0,4.17);
  look(0,0,1.64,0,240);
  assert(!hub.unlocked);
  move(0,0,1.11);look(0,0,1.6,0,32);
  assert(!hub.collected,'walking straight through the lock');
  look(0,0,1.6,6);
  assert(hub.unlocked);
  collect(0);
  // Looking at a blocked passage keeps it sealed. Looking away opens it.
  for(const i of [2,4]){
    look(i,0,1.87,5);
    assert(w.gates[i-1].index!==0);
    look(i,0,1.87,18);
    assert.equal(w.gates[i-1].index,0);
  }
  move(1,0,2.85);look(1,0,1.7,0,240);
  assert.equal(garden.stage,0);
  for(let j=1;j<=3;j++){
    look(1,0,1.66,6,176);
    assert.equal(garden.stage,j,'one season per look');
    look(1,0,2.12,0);
  }
  collect(1);
  move(2,0,3.43);
  look(2,-2.58,.6,1.88,130);
  assert.equal(game.rabbit.position.x,-2.58);
  move(2,-2.34,1.99);look(2,3,1.64,1.99,4);
  for(let j=0;j<122;j++){
    w.move(cam.position,0,.045);step();
  }
  look(2,4.4,1.61,1.99,85);
  assert(hare.unlocked,'hare never reached its pad');
  look(2,5,1.64,2);
  collect(2);
  const side=aspect<1?1:-1;
  move(3,side*2.39,2.14);look(3,0,1.6,0);
  move(3,-side*2.39,2.14);look(3,side*2.39,1.6,2.14,65);
  assert.equal(mirror.stage,0,'imprint created in view');
  look(3,-side*4,1.6,2.14);assert.equal(mirror.stage,1);
  move(3,0,2.14);look(3,side*2.39,1.62,2.14);assert(!mirror.unlocked);
  move(3,-side*2.39,2.14);look(3,side*2.39,1.62,2.14);
  assert(mirror.unlocked);
  look(3,-side*4,1.62,2.14);
  collect(3);
  move(4,0,1.58);look(4,0,1.11,0);
  assert.equal(gravity.stage,0);
  look(4,0,3.96,0);look(4,0,.34,0);
  assert.equal(gravity.stage,2);
  assert(!gravity.ready);
  look(4,0,5.5,1.18);
  assert(gravity.unlocked);
  collect(4);
  assert.equal(game.found,15);
  look(4,0,1.6,-3);
  assert.equal(game.memory.index,15);
  move(0,0,2.53);look(0,0,1.5,0,114);
  assert(game.flock.some(b=>b.visible),'missing constellation');
  look(0,0,1.5,0,465);
  assert(game.finale>=9&&game.flock.every(b=>!b.visible));
  console.log('Solved all four rooms, hub and finale at aspect '+aspect);
}
play(16/9);
play(9/16);
play(32/9);



// Exercise the default, streaming world separately from the fixed gallery.
const Drift=vm.runInContext('Drift',sandbox);
const scene=new T.Scene(), sounds=[];
const drift=new Drift(scene,(...note)=>sounds.push(note));
const eye=new T.PerspectiveCamera(66,16/9,.035,25.6);
eye.rotation.order='YXZ';
eye.position.set(1.45,1.62,0);
const originalPlan=drift.plan.bind(drift), originalCast=drift.recast.bind(drift);
const kinds=new Set(),holes=new Set();
let checks=0;
drift.plan=(edge,...options)=>{
  if(edge.root){
    assert(drift.mutable(edge),'changed an observed or audible passage');
    checks++;
  }
  originalPlan(edge,...options);
  kinds.add(edge.style);
  if(edge.style==='cut')holes.add(JSON.stringify(edge.holes));
};
drift.recast=(c,a)=>{
  if(a.next<=drift.time){
    assert(!drift.current.intersectsBox(a.box)&&!drift.previous.intersectsBox(a.box));
    assert(c.soundUntil<=drift.time,'changed a sounding cell');
  }
  originalCast(c,a);
};
function explore(n){
  for(let i=0;i<n;i++)drift.update(eye,1/30);
}
function connected(){
  const seen=new Set([drift.cell(Math.round(eye.position.x/10),Math.round(eye.position.z/10))]);
  for(const c of seen)for(const e of c.edges)if(e.holes.length)seen.add(e.a===c?e.b:e.a);
  assert.equal(seen.size,49,'disconnected graph');
  assert.equal(drift.cells.size,49);
  assert.equal(drift.edges.size,84);
  for(const [i,c] of drift.sites.entries()){
    assert.equal(c.site,i);
    assert.equal(drift.cell(c.x,c.z),c);
    assert.equal(drift.wingAt(drift.centers[i]),i);
  }
}
explore(165);
assert(drift.stats.processions>=1,'long gaze did not align arches');
eye.rotation.x=1.24;explore(52);
eye.rotation.x=-1.24;explore(47);
assert(drift.stats.tides>0&&Array.from(drift.cells.values()).some(c=>c.parts.some(a=>a.inverted)));
eye.rotation.x=0;
const first=[...drift.edges.values()].filter(e=>drift.current.intersectsBox(e.box));
const snapshot=first.map(e=>JSON.stringify([e.style,e.hour,e.holes,e.minute]));
explore(185);
assert.deepEqual(first.map(e=>JSON.stringify([e.style,e.hour,e.holes,e.minute])),snapshot);
for(let j=0;j<52;j++){
  eye.rotation.y+=.85;
  explore(9);connected();
}
assert(checks>12&&kinds.size===5&&holes.size>5);
assert(drift.stats.visits>0&&sounds.length>4);
const start=drift.cell(0,0);
for(let j=1;j<=24;j++){
  eye.position.set(10*j,1.62,0);
  eye.rotation.y=j*.44;
  explore(10);connected();
}
assert(!drift.cells.has('0,0')&&!scene.children.includes(start.deck));
for(let j=23;j>=0;j--){
  eye.position.set(10*j,1.62,0);
  explore(4);connected();
}
assert.notEqual(drift.cell(0,0),start,'forgotten geometry restored');
console.log('Streaming, sound locks, tides, gaze and connectivity passed.',drift.stats);



// Observe a window, then turn away. The borrowed moon must not open the
// wall while it is visible, nor while the sound emitted there is decaying.
eye.position.set(0,1.62,0);
const pane=drift.edges.get('0,-5');
for(const e of drift.edges.values())if(e.style==='wall')originalPlan(e,true,'open');
originalPlan(pane,false,'wall');
drift.borrowed=null;drift.pending=null;
eye.rotation.set(.165,0,0);
explore(59);
assert(drift.borrowed===pane,'window was not registered');
assert.equal(pane.style,'wall');
drift.ring(pane.b,392,.1,1);
eye.rotation.y=Math.PI;explore(25);
assert.equal(pane.style,'wall');
explore(16);
assert.equal(pane.style,'transit');
assert.equal(pane.holes.length,1);
assert(pane.box.containsBox(new T.Box3().setFromObject(pane.root,true)));
assert(drift.stats.transits>=1);
scene.updateMatrixWorld(true);
for(const e of drift.edges.values())
  assert(e.box.containsBox(new T.Box3().setFromObject(e.root,true)),e.style+' outside protected volume');
for(const c of drift.cells.values())for(const a of c.parts)
  assert(a.box.containsBox(new T.Box3().setFromObject(a.root,true)),a.kind+' outside protected volume');
console.log('Borrowed moon, audio persistence and geometry bounds passed.');

// Drive the input handlers with and without the browser's pointer-lock grant.
let next,now=0,requested=0,yaw;
const handlers={},bind=(name,fn)=>{handlers[name]=fn;};
const canvas={style:{},focus(){},addEventListener:bind,requestPointerLock(){requested++;}};
const doc={pointerLockElement:null,querySelector:()=>canvas,addEventListener:bind};
Object.assign(sandbox,{
  window:{},innerWidth:1200,innerHeight:720,devicePixelRatio:1,
  URLSearchParams,location:{search:''},addEventListener:bind,document:doc,
  performance:{now:()=>now},requestAnimationFrame:fn=>{next=fn;},
  THREE:{...T,WebGLRenderer:class {
    setPixelRatio(){}
    setSize(){}
    render(scene,cam){yaw=cam.rotation.y;}
  }}
});
load('game.js');
const tick=()=>next(now+=20);
tick();
const mouse={pointerType:'mouse',button:0,target:canvas,clientX:605,movementX:23,movementY:0};
handlers.pointerdown(mouse);
assert.equal(requested,1);
handlers.mousemove(mouse);tick();assert(yaw<0,'unlocked fallback');
let saved=yaw;
handlers.keydown({code:'Escape'});handlers.mousemove(mouse);tick();assert.equal(yaw,saved);
handlers.pointerdown(mouse);
doc.pointerLockElement=canvas;handlers.pointerlockchange();
handlers.mousemove({...mouse,target:null});tick();assert(yaw<saved,'locked view');
saved=yaw;doc.pointerLockElement=null;handlers.pointerlockchange();
handlers.mousemove(mouse);tick();assert.equal(yaw,saved);
console.log('Click to look, locked mouse, fallback and release passed.');


