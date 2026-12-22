// Run node afterglance/wing/check.cjs. Add --sample for the 800-round comparison.
const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm");
const read=f=>fs.readFileSync(__dirname+"/../"+f+".js","utf8");
const files=["rooms/plan","rooms/build","home/life","home/space","home/veil","home/run",
  "home/light","home/build","home/view","home/game","wing/craft","wing/glaze","wing/sight","wing/route","wing/flight","wing/play"];
const {T,R,L,V,S,W,Marquetry,homeFinish,Migration,Veils}=new Function("THREE",files.map(read).join("\n")+
  ";return {T:THREE,R:Rooms,L:Life,V:Veil,S:Household,W:Manifold,Marquetry,homeFinish,Migration,Veils:DetailSight}")
  (vm.runInNewContext(read("vendor/three.r170.min")+";THREE"));
function parts(){
  const mat=homeFinish(true);
  for(const kind in L.size)for(let i=0;i<36;i++){
    const o=L.item(kind,0,0,i%2,i%4<2?1:-1,R.random(i));
    o.on=!!(i%3);
    const key=i%2?["desk","shelf","chest"].indexOf(kind):-1;
    const m=Marquetry.build(o,mat,new Map(),key),q=m.geometry;
    q.computeBoundingBox();
    const {min,max}=q.boundingBox,b=V.box(o);
    assert(min.x>=b[0]&&min.z>=b[1]&&max.x<=b[2]&&max.z<=b[3]&&min.y>=b[4]&&max.y<=b[5],kind+" exceeds hull");
    const parts=[...m.userData.parts.values()];
    assert(parts.length>=2);
    if(!i){
      // Simulate a reroll that changes the number of vertices of an early
      // part. Every sibling must retain its original positions and finishes.
      const other=Marquetry.build(o,mat,new Map([[parts[0].key,82377]]),key);
      const values=(mesh,p)=>mesh.geometry.attributes.position.data.array.subarray(p.start*14,p.stop*14);
      for(const piece of parts.slice(1))assert.deepEqual(values(m,piece),values(other,other.userData.parts.get(piece.key)));
      other.geometry.dispose();
    }
    q.dispose();
  }
}
function sites(){
  for(let i=0;i<100;i++){
    const run=new S(i),{sites,rooms}=Migration.layout(run);
    const [x,z]=run.eye;assert(!run.blocked(x,z));
    for(let j=0;j<3;j++){
      const [u,v]=Migration.approach(sites[j],.37);
      assert(!run.blocked(u,v));
      assert(Migration.route(run,{x,z},rooms[j],sites[j]).length>1);
    }
  }
}
function finish(seed){
  const w=new W(new T.Scene(),seed),st=w.extension.story;
  const c=new T.PerspectiveCamera(66,16/9,.04,w.far),p=c.position;
  c.rotation.order="YXZ";p.set(w.start.x,1.62,w.start.z);
  c.rotation.set(w.pitch,w.yaw,0);
  const step=(dt=.12)=>w.update(c,dt);
  const focus=()=>{c.lookAt(st.target);step(0);};
  step(0);
  assert(st.aiming);
  w.observe(c);st.started=true;
  for(let i=0;i<5;i++)step(.33);
  assert.equal(st.hold,0);
  w.observe(c);
  function approach(){
    for(let count=0;count<4;count++){
      focus();
      if(st.aiming)return;
      const points=Migration.route(w.run,p,st.rooms[st.stop],st.sites[st.stop]);
      for(const q of points.slice(1)){
        const dx=q.x-p.x,dz=q.z-p.z,k=Math.ceil(Math.hypot(dx,dz)/.22);
        for(let s=0;s<k;s++){w.move(p,dx/k,dz/k);step(.066);}
        assert(Math.hypot(p.x-q.x,p.z-q.z)<.065,"blocked on path to "+st.index+"/"+seed);
      }
    }
    assert.fail("cannot reach "+st.index+"/"+seed);
  }
  for(let i=0;i<3;i++){
    approach();
    assert.equal(st.index,i);
    assert.equal(st.phase,"letter");
    if(i===1)w.act(c);
    else for(let k=0;k<8;k++)step();
    assert.equal(st.phase,"turn");
    for(let k=0;k<4;k++)step();
    assert.equal(st.phase,"turn");
    c.rotation.y+=Math.PI;step(.25);
    assert.equal(st.phase,"turn");
    step();step();assert.equal(st.phase,"bird");
    focus();assert(st.aiming);
    for(let k=0;k<8;k++)step();
    assert.equal(st.phase,"flying");
    for(let k=0;k<50&&st.phase==="flying";k++)step();
    assert.equal(st.index,i+1);
  }
  approach();assert.equal(st.phase,"home");
  w.act(c);assert.equal(st.phase,"dawn");
  for(let k=0;k<55;k++)step();
  assert(st.end);
  console.log({seed,phase:st.phase,coarse:w.run.edits,...w.extension.tallies});
}
function localTest(parts){
  const result={edits:0,same:0,close:0,small:0,localSmall:0,nearSmall:0,partial:0};
  for(let i=0;i<10;i++){
    const run=new S(i),g=V.lens(...run.eye);
    const world={run,scene:new T.Scene(),mat:homeFinish(),history:[],meshes:new Map()};
    const w=parts?new W.extension(world,new URLSearchParams("free")):null;
    for(let k=0;k<80;k++){
      const r=run.s.rs.find(r=>L.gap(...run.eye,r)===0);
      const items=[...run.s.life.get(r).list,...run.s.sides.get(r),r];
      // Match World.update ordering. A newly proposed object becomes
      // eligible for a component change only after the next sync.
      if(w)for(const room of run.s.rs){
        if(L.gap(g.x,g.z,room)>4.5)continue;
        for(const o of run.s.life.get(room).list)if(!world.meshes.has(o))world.meshes.set(o,w.build(o));
      }
      const edit=run.step(g);
      if(edit){
        result.edits++;
        if(edit.change.gone.some(o=>items.includes(o)))result.same++;
        if(edit.change.gone.some(o=>L.gap(...run.eye,V.box(o))<2))result.close++;
      }
      if(!w)continue;
      world.history.length=0;w.step(g,g);
      for(const h of world.history){
        const old=h.change.gone[0],fresh=h.change.born[0];
        assert.equal(old.key,fresh.key);
        assert(Veils.allow([old.volume,fresh.volume],[Veils.view(g,run.s,true)]));
      }
    }
    if(w){
      const n=w.tallies;
      result.small+=n.edits;result.localSmall+=n.same;
      result.nearSmall+=n.close;result.partial+=n.split;
    }
  }
  console.log(result);return result;
}
if(process.argv.includes("--sample")){
  const old=localTest(false),next=localTest(true);
  assert(next.localSmall>next.small*.5&&next.nearSmall>old.close&&next.partial>0);
}
function edge(){
  const view=yaw=>{
    const g=V.lens(0,0,yaw,1,0,66,1.62);
    return {g,planes:Veils.lens(g),faces:[]};
  };
  const f=view(0),up=view(Math.PI);
  const low=[-.1,-1,.1,-.82,.14,.32],tall=[-.1,-1,.1,-.82,.14,1.52];
  assert(Veils.allow([low],[f]));
  assert.equal(Veils.allow([low,tall],[f]),0);
  assert.equal(Veils.allow([tall,low],[f]),0);
  assert.equal(Veils.allow([tall],[up,f]),0);
  f.faces=V.screen(f.g,[-1,-.58,1,-.46,0,2.6]);
  assert.equal(Veils.allow([tall],[f]),2);
}
parts();sites();edge();
for(const seed of [12,3,5,926])finish(seed);
console.log("Passed component bounds, isolated edits, routes and three-letter journeys.");
