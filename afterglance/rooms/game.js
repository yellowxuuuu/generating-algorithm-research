"use strict";
const Manifold=(()=>{
  const {radius,clamp}=Rooms,period=.47;
  const query=typeof location==="undefined"?null:new URLSearchParams(location.search);
  const seed=()=>query?.has("seed")?Number(query.get("seed"))>>>0:Math.floor(Math.random()*4294967296);
  class World{
    constructor(scene,id=seed()){
      this.scene=scene;this.ground=0;
      this.chain=new Rooms.Chain(id);
      this.start=this.chain.start;
      this.mat=roomFinish(this.chain.s.outer);
      this.meshes=new Map();this.elapsed=0;this.history=[];this.previous=null;
      this.map=typeof document==="undefined"?null:document.getElementById("plan");
      this.paused=query?.has("pause")||false;
      if(this.map){
        this.map.hidden=!query.has("map");
        addEventListener("keydown",e=>{
          if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
          if(e.code==="KeyM")this.map.hidden=!this.map.hidden;
          if(e.code==="KeyP")this.paused=!this.paused;
          if(e.code==="KeyN"){this.paused=true;this.once=true;}
        });
        let tap=0,side;
        document.addEventListener("pointerdown",e=>{
          if(e.pointerType!=="touch"||e.clientY>innerHeight*.22)return;
          const t=performance.now(),corner=e.clientX/innerWidth;
          if(corner>.28&&corner<.72)return;
          const right=corner>.5;
          if(t-tap<330&&tap&&side===right){
            if(right)this.map.hidden=!this.map.hidden;
            else this.paused=!this.paused;
            tap=0;
          }else{tap=t;side=right;}
        });
      }
      this.sync();
    }
    sync(){
      const s=this.chain.s,parts=Rooms.parts(s);
      for(const [k,m] of this.meshes)if(k!=="outer"&&!parts.has(k)){
        this.scene.remove(m);m.geometry.dispose();this.meshes.delete(k);
      }
      const add=(k,b)=>{
        if(this.meshes.has(k))return;
        const m=Joinery.build(k,b,this.mat,this.chain.seed);
        this.meshes.set(k,m);this.scene.add(m);
      };
      add("outer",{outer:s.outer});parts.forEach((p,k)=>add(k,p));
      this.solids=Array.from(this.meshes.values()).flatMap(m=>m.userData.solid);
    }
    blocked(x,z){
      for(const r of this.solids){
        if(x<=r[0]-radius||z<=r[1]-radius||x>=r[2]+radius||z>=r[3]+radius)continue;
        if((x-clamp(x,r[0],r[2]))**2+(z-clamp(z,r[1],r[3]))**2<radius*radius)return true;
      }
      return false;
    }
    move(p,dx,dz){
      const n=Math.ceil(Math.hypot(dx,dz)/.08);
      for(let i=0;i<n;i++){
        if(!this.blocked(p.x+dx/n,p.z))p.x+=dx/n;
        if(!this.blocked(p.x,p.z+dz/n))p.z+=dz/n;
      }
    }
    update(camera,dt){
      // The shared post-process reads matrixWorld before renderer.render().
      camera.updateMatrixWorld();
      const {x,y,z}=camera.position;
      const g=Rooms.sight(x,z,camera.rotation.y,camera.aspect,camera.rotation.x,camera.fov,y);
      if(!this.paused){
        this.elapsed+=dt;
        this.history=this.history.filter(h=>(h.alpha-=dt/1.32)>0);
      }
      if(this.elapsed>=period||this.once){
        this.elapsed=this.once?0:this.elapsed%period;
        this.once=false;
        const move=this.chain.step(this.previous?[g,this.previous]:[g]);
        if(move){
          this.sync();
          if(this.paused)this.history=[];
          this.history.push({change:move.change,alpha:1});
        }
      }
      this.previous=g;
      if(this.map&&!this.map.hidden)RoomMap.draw(this.map,this.chain.s,g,this.history,this.solids,this.paused);
    }
  }
  World.period=period;
  return World;
})();
