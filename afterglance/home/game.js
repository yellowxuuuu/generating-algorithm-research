"use strict";
const Manifold=(()=>{
  const T=THREE,query=typeof location==="undefined"?null:new URLSearchParams(location.search);
  const seed=()=>query?.has("seed")?Number(query.get("seed"))>>>0:Math.floor(Math.random()*4294967296);
  const period=.43;
  const cameraView=c=>Veil.lens(c.position.x,c.position.z,c.rotation.y,c.aspect,c.rotation.x,c.fov,c.position.y);
  class World{
    constructor(scene,id=seed()){
      this.scene=scene;this.run=new Household(id);this.meshes=new Map();
      this.mat=homeFinish();this.time=0;this.history=[];
      const [x,z]=this.run.eye;
      this.start={x,z};this.pitch=-.085;this.far=Home.FAR;this.ground=0;
      this.paused=query?.has("pause")||false;
      this.fly=query?.has("fly");
      this.ray=new T.Raycaster();this.ray.far=3.35;
      this.debug=new T.Group();scene.add(this.debug);this.debug.visible=false;
      if(World.extension)this.extension=new World.extension(this,query);
      this.sync(this.start.x,this.start.z);
      this.extension?.ready();
      if(typeof document==="undefined"||!document.getElementById("plan"))return;
      const get=id=>document.getElementById(id);
      this.map=get("plan");this.thumb=get("thumb");this.dot=get("dot");this.map.hidden=!query.has("map");
      addEventListener("keydown",e=>{
        if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
        if(e.code==="KeyM")this.map.hidden=!this.map.hidden;
        if(e.code==="KeyP")this.paused=!this.paused;
        if(e.code==="KeyN"){this.paused=true;this.once=true;}
      });
      installTuning(this,query);
      let tap=0,corner;
      document.addEventListener("pointerdown",e=>{
        if(e.pointerType!=="touch")return;
        if(e.clientY<innerHeight*.22||e.clientY>innerHeight*.82){
          const k=(e.clientX>innerWidth/2?1:0)+(e.clientY>innerHeight*.5?2:0),t=performance.now();
          if(t-tap<360&&tap&&corner===k){
            if(k===0)this.paused=!this.paused;
            if(k===1)this.map.hidden=!this.map.hidden;
            if(k===2)this.switchView();
            if(k===3){this.paused=true;this.once=true;}
            tap=0;
          }else{tap=t;corner=k;}
        }else if(Math.hypot(e.clientX-innerWidth/2,e.clientY-innerHeight/2)<68)this.tap=true;
      });
    }
    sync(x,z){
      const items=new Set(Home.all(this.run.s).filter(v=>Life.gap(x,z,Veil.box(v))<16.75));
      for(const [v,m] of this.meshes)if(!items.has(v)){
        this.scene.remove(m);m.geometry.dispose();this.meshes.delete(v);
      }
      for(const v of items)if(!this.meshes.has(v)){
        const mesh=this.extension?.build(v)??Dwelling.build(v,this.mat,this.run.seed);
        mesh.updateMatrixWorld();this.meshes.set(v,mesh);this.scene.add(mesh);
      }
      this.cache=[x,z];this.objects=Array.from(this.meshes.values());
    }
    target(c){
      if(this.observer)return;
      c.updateMatrixWorld();
      this.ray.setFromCamera({x:0,y:0},c);
      const hit=this.ray.intersectObjects(this.objects,false)[0];
      const v=hit?.object.userData.part;
      return v&&Dwelling.action(v)?v:null;
    }
    act(camera){
      if(this.observer||this.extension?.act(camera))return;
      const v=this.target(camera);
      if(!v)return;
      this.flip(v);
    }
    flip(v){
      if(!Dwelling.action(v)||!this.meshes.has(v))return;
      // An intentional action is the one allowed visible edit. The entire
      // travel envelope stays reserved, so it cannot trap the player.
      v.on=!v.on;
      const m=this.meshes.get(v);
      this.meshes.delete(v);this.scene.remove(m);m.geometry.dispose();
      this.sync(...this.cache);
      this.run.locks.set(v,1.55);
    }
    move(p,dx,dz){this.run.move(p,dx,dz);}
    observe(camera){
      if(this.observer){
        camera.position.copy(this.observer.position);camera.rotation.copy(this.observer.rotation);
        camera.far=this.far;this.observer=null;
        if(this.thumb)this.thumb.hidden=true;
      }else{
        this.observer=camera.clone();
        const yaw=camera.rotation.y;
        camera.position.x-=Math.sin(yaw)*1.24;camera.position.z-=Math.cos(yaw)*1.24;
        camera.position.y=10.95;camera.rotation.set(-1.235,yaw,0);
        camera.far=33;
        if(this.extension?.split)this.extension.frameShelf(camera,true);
      }
      camera.updateProjectionMatrix();
    }
    limitFlight(p){
      const o=this.observer.position,dx=p.x-o.x,dz=p.z-o.z,l=Math.hypot(dx,dz);
      if(l>12.5){p.x=o.x+dx/l*12.5;p.z=o.z+dz/l*12.5;}
    }
    overlay(g){
      if(this.indicator)for(const o of this.indicator){
        this.debug.remove(o);o.geometry.dispose();o.material.dispose();
      }
      this.indicator=[];
      const add=m=>{this.debug.add(m);this.indicator.push(m);};
      const path=HomeView.fan(this.run.s,g).map(p=>new T.Vector3(p[0],.09,p[1]));
      path.push(path[0]);
      const line=new T.LineBasicMaterial({color:0x81e6ff,depthTest:false,transparent:true,opacity:.8});
      add(new T.Line(new T.BufferGeometry().setFromPoints(path),line));
      const surface=[];
      for(let i=1;i<path.length-1;i++)surface.push(path[0],path[i],path[i+1]);
      add(new T.Mesh(new T.BufferGeometry().setFromPoints(surface),new T.MeshBasicMaterial({color:0x398eff,side:T.DoubleSide,transparent:true,opacity:.23,depthWrite:false})));
      const player=new T.Mesh(new T.CapsuleGeometry(.21,1.11,6,12),new T.MeshBasicMaterial({color:0xffb34c}));
      player.position.set(g.x,.81,g.z);add(player);
      const head=new T.Mesh(new T.SphereGeometry(.19,12,8),new T.MeshBasicMaterial({color:0xffe6a8}));
      head.position.set(g.x,1.676,g.z);add(head);
      const eye=new T.Mesh(new T.ConeGeometry(.16,.52,8),new T.MeshBasicMaterial({color:0x5cefff}));
      eye.position.set(g.x-.36*Math.sin(g.yaw),1.615,g.z-.36*Math.cos(g.yaw));
      eye.rotation.set(-Math.PI/2,g.yaw,0,"YXZ");add(eye);
      if(this.extension?.split)for(const o of this.indicator)o.visible=false;
      for(const h of this.history)for(const v of h.change.gone){
        const [x,z,u,w,y,top]=Veil.box(v);
        const guide=new T.Box3Helper(new T.Box3(new T.Vector3(x,y,z),new T.Vector3(u,Math.min(top,2.45),w)),0xff6432);
        guide.userData.edit=h;guide.material.transparent=true;guide.material.depthWrite=false;add(guide);
      }
    }
    update(camera,dt){
      camera.userData.clipRadius=this.far;
      const player=this.observer||camera;
      if(this.observer){
        player.fov=camera.fov;player.aspect=camera.aspect;player.updateProjectionMatrix();
      }
      camera.updateMatrixWorld();player.updateMatrixWorld();
      const g=cameraView(player),{x,z}=g;
      let changed=this.run.stream(x,z);
      if(!this.paused){
        this.time+=dt;
        this.history=this.history.filter(h=>(h.alpha-=dt/1.34)>0);
      }
      for(const [v,left] of this.run.locks){
        if(left<dt)this.run.locks.delete(v);else this.run.locks.set(v,left-dt);
      }
      const period=this.run.settings.period;
      if(this.once||(!this.paused&&this.time>=period)){
        this.time=this.once?0:this.time%period;this.once=false;
        const prev=this.previous||g;
        const move=this.run.step(g,prev);
        if(this.paused)this.history=[];
        if(move){
          this.history.push({...move,alpha:1});
          changed=true;
        }
        this.extension?.step(g,prev,move);
      }
      if(changed||Math.hypot(x-this.cache[0],z-this.cache[1])>.76)this.sync(x,z);
      if(this.tap){this.tap=false;this.act(camera);}
      this.extension?.update(player,dt,g,this.previous||g);
      this.previous=g;
      if(this.map&&!this.map.hidden)HomeView.map(this.map,this.run.s,g,this.history,this.paused);
      if(this.dot)this.dot.hidden=this.extension?.aiming||!this.target(camera);
    }
    draw(display,camera,wire,renderer){
      camera.userData.cut=this.mat.uniforms.cut.value=0;this.mat.uniforms.radius.value=this.far;this.debug.visible=false;
      camera.userData.clipRadius=this.far;
      for(const m of this.meshes.values())m.userData.flash=0;
      if(!this.observer){display(wire);return;}
      // Render the actual locked player's camera, including current
      // occlusion, at the same aspect ratio as the flying observer.
      if(this.thumb){
        const c=this.observer;
        const position=camera.position.clone(),rotation=camera.rotation.clone(),far=camera.far;
        camera.position.copy(c.position);camera.rotation.copy(c.rotation);
        camera.far=this.far;camera.updateMatrixWorld();camera.updateProjectionMatrix();
        display(false);
        const h=Math.round(this.thumb.width/camera.aspect);
        if(this.thumb.height!==h)this.thumb.height=h;
        this.thumb.hidden=false;
        this.thumb.getContext("2d").drawImage(renderer.domElement,0,0,this.thumb.width,h);
        camera.position.copy(position);camera.rotation.copy(rotation);camera.far=far;
        camera.updateMatrixWorld();camera.updateProjectionMatrix();
      }
      const revision=this.run.edits+(this.extension?.tallies.edits||0);
      if(this.observer!==this.overlayEye||this.overlayEdit!==revision||this.overlayCount!==this.history.length){
        this.overlay(this.previous);this.overlayEye=this.observer;this.overlayEdit=revision;this.overlayCount=this.history.length;
      }
      for(const o of this.indicator)if(o.userData.edit)o.material.opacity=o.userData.edit.alpha;
      for(const h of this.history)for(const v of h.change.born){
        const m=this.meshes.get(v);if(m)m.userData.flash=h.alpha;
      }
      this.extension?.highlight(this.history);
      this.debug.visible=true;camera.userData.cut=this.mat.uniforms.cut.value=camera.position.y>3.12?3.015:0;
      camera.userData.clipRadius=this.mat.uniforms.radius.value=34;
      display(wire);
    }
  }
  World.period=period;World.cameraView=cameraView;
  return World;
})();
