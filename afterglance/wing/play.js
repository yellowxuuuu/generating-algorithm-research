"use strict";
// Keep the coarse, walkable dissection and its collision solver. Schedule
// fine edits separately so a successful edit down the hall never consumes
// the current room's quota.
Manifold.extension=class Workshop{
  constructor(world,query){
    this.world=world;this.run=world.run;
    world.scene.userData.contact=true;
    world.mat.dispose();world.mat=homeFinish(true);
    this.states=new WeakMap();
    this.touched=new WeakMap();
    this.rng=Rooms.random(this.run.seed^0x6da53be);
    this.frame=0;
    this.tallies={same:0,edits:0,split:0,close:0,covered:0};
    Object.assign(this.run.settings,{roomBias:.53,details:3});
    if(!query?.has("free"))this.story=new Flight(world,query);
    this.split=this.story&&query?.has("split")&&this.run.seed===12;
  }
  // Frame the comparison plate in the live game. Only the pinned
  // player's pose participates in the two-frame visibility tests.
  frameShelf(camera,overview){
    const shelf=this.story.sites[1];
    if(overview){
      camera.position.copy(Migration.point(shelf,-.66,1.2,shelf.d+1.68));
      camera.lookAt(shelf.x,1.07,shelf.z);
    }else{
      const p=camera.position.copy(Migration.point(shelf,0,1.62,shelf.d+1.01));
      const half=Math.atan(camera.aspect*Math.tan(camera.fov*Math.PI/360));
      camera.rotation.set(0,Math.atan2(p.x-shelf.x,p.z-shelf.z)+half+.019,0);
    }
    camera.updateMatrixWorld();
  }
  ready(){this.story?.ready();}
  build(v,state=this.states.get(v)){
    const m=v.kind?Marquetry.build(v,this.world.mat,state,this.story?.sites.indexOf(v)??-1):
      Dwelling.build(v,this.world.mat,this.run.seed,gild);
    // Use the same conservative bounds for ray picking and culling. Thin
    // room slabs otherwise cost a triangle scan on nearly every mouse move.
    const [x,z,u,d,y,h]=Veil.box(v);
    const box=new THREE.Box3(new THREE.Vector3(x,y,z),new THREE.Vector3(u,h,d)).translate(m.position.clone().negate());
    m.geometry.boundingBox=box;
    m.geometry.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
    return m;
  }
  step(g,previous){
    this.frame++;
    const {run,world,rng}=this,s=run.s,p=run.settings;
    if(!p.details)return;
    const room=s.rs.find(r=>Life.gap(g.x,g.z,r)===0);
    if(!room)return;
    const views=[DetailSight.view(g,s,p.cover)];
    if(g!==previous)views.push(DetailSight.view(previous,s,p.cover));
    const candidates=[];
    for(const r of s.rs){
      if(Life.gap(g.x,g.z,r)>4.5)continue;
      for(const v of s.life.get(r).list){
        const mesh=world.meshes.get(v);
        if(!mesh||run.locks.has(v))continue;
        const age=this.touched.get(v);
        const parentVisible=DetailSight.visible(Veil.box(v),views[0]);
        for(const part of mesh.userData.parts.values()){
          const gap=Life.gap(g.x,g.z,part.volume);
          if(gap>6.5)continue;
          const last=age?.get(part.key);
          if(last&&this.frame-last<4)continue;
          const reason=DetailSight.allow([part.volume],views);
          if(!reason)continue;
          // An exponential race samples close, partially visible supports
          // first. A second pass permits more than one cell on a single shelf.
          const key=-Math.log(Math.max(.00001,rng()))*(.55+gap*gap)*
            (parentVisible?.18:1)*(r===room?.035:1);
          candidates.push({part,room:r,score:key,parentVisible});
        }
      }
    }
    candidates.sort((a,b)=>a.score-b.score);
    const used=new Set(),next=[];
    let attempts=0,landed=0;
    for(const c of candidates){
      if(used.has(c.part.owner))next.push(c);
      else if(tryPart.call(this,c))used.add(c.part.owner);
      if(landed>=p.details||attempts>=p.details*4)return;
    }
    for(const c of next){
      tryPart.call(this,c);
      if(landed>=p.details||attempts>=p.details*4)return;
    }
    function tryPart(c){
      attempts++;
      const {key,owner:v}=c.part,mesh=world.meshes.get(v);
      const old=mesh.userData.parts.get(key);
      const state=new Map(this.states.get(v));
      state.set(key,(rng()*4294967296)>>>0);
      const candidate=this.build(v,state),fresh=candidate.userData.parts.get(key);
      const reason=fresh&&DetailSight.allow([old.volume,fresh.volume],views);
      if(!reason||sameRegion(mesh,old,candidate,fresh)){
        candidate.geometry.dispose();return false;
      }
      mesh.geometry.dispose();
      mesh.geometry=candidate.geometry;
      mesh.userData.parts=candidate.userData.parts;
      mesh.userData.changes=state;
      this.states.set(v,state);
      if(!this.touched.has(v))this.touched.set(v,new Map());
      this.touched.get(v).set(key,this.frame);
      world.history.push({change:{gone:[old],born:[fresh]},alpha:1,op:"part",verdict:reason===2?"occluded":"outside"});
      const t=this.tallies;
      t.edits++;t.same+=Number(c.room===room);
      t.close+=Number(Life.gap(g.x,g.z,old.volume)<2);
      t.split+=Number(c.parentVisible);t.covered+=Number(reason===2);
      landed++;
      return true;
    }
    function sameRegion(a,u,b,v){
      if(u.stop-u.start!==v.stop-v.start)return false;
      const A=a.geometry.attributes.position.data.array,B=b.geometry.attributes.position.data.array;
      for(let i=0;i<(u.stop-u.start)*14;i++)if(i%14!==13&&A[u.start*14+i]!==B[v.start*14+i])return false;
      return true;
    }
  }
  highlight(history){
    // Tag only the vertices of changed cells. In first person flash=0,
    // including in the pinned camera's live thumbnail.
    for(const h of history)if(h.op==="part"){
      const {owner,key}=h.change.born[0],mesh=this.world.meshes.get(owner);
      if(!mesh||mesh.userData.flash>0)continue;
      const piece=mesh.userData.parts.get(key);
      if(!piece)continue;
      const data=mesh.geometry.attributes.position.data;
      if(!mesh.userData.flash){
        for(let j=13;j<data.array.length;j+=14)data.array[j]=0;
        mesh.userData.flash=-1;
      }
      for(let j=piece.start;j<piece.stop;j++)data.array[j*14+13]=h.alpha;
      data.needsUpdate=true;
    }
  }
  act(camera){return this.story?.act(camera);}
  update(camera,dt,g,prev){
    this.story?.update(camera,dt,g,prev);
    this.aiming=this.story?.aiming;
  }
};
