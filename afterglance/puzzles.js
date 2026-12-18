// Four independent rooms share a single rule: remembering a sight is instant,
// but every change it causes must wait until its full geometry has left view.
class Almanac {
  constructor(world,play){
    this.world=world;
    this.play=play;
    this.found=0;
    this.time=0;
    this.finale=-1;
    this.inv=world.rooms.map(r=>{
      r.updateWorldMatrix(true,false);
      return r.matrixWorld.clone().invert();
    });
    this.local=new THREE.Vector3();
    this.forward=new THREE.Vector3();
    this.diff=new THREE.Vector3();
    this.wings=[];
    this.hint=3;
    const R=Relics;
    const slot=(mount,pieces,index=0,type='puzzle')=>
      world.slot(Atelier.group(mount),pieces,index,type,true);
    const on=(i,x,z)=>Atelier.group(world.rooms[i],x,0,z);
    for(const display of world.exhibits){
      display.controlled=true;
      world.change(display,0);
    }
    for(let i=0;i<=4;i++){
      const room=world.rooms[i];
      const state={i,stage:0,seen:false,focus:0,unlocked:false,collected:false,pickup:-1,ready:false};
      if(world.roaming&&i===0){
        this.wings.push({...state,collected:true,unlocked:true,pickup:1});
        continue;
      }
      state.bird=slot(room,[R.empty(),R.crane(!i)],i===1||i===4?0:1,'bird');
      if(i!==1&&i!==4)state.cage=slot(room,[R.seal(i),R.empty()]);
      if(i&&!world.roaming){
        const gate=world.gates[i-1];
        gate.controlled=true;
        state.door=gate;
        state.sign=slot(world.entries[i-1],[R.guide(i,0),R.guide(i,1),R.guide(i,2)],gate.index?0:1,'sign');
        world.windows[i-1].controlled=true;
      }
      this.wings.push(state);
    }
    if(!world.roaming){
      this.memory=slot(world.rooms[0],Array.from({length:16},(_,i)=>R.wreath(i)));
      this.memory.variants[0].visible=false;
    }
    this.tree=slot(world.rooms[1],[0,1,2,3].map(R.blossom),0,'tree');
    this.rabbit=R.hare();
    this.rabbit.position.set(-2.58,0,1.88);
    world.rooms[2].add(this.rabbit);
    this.rabbitPad=new THREE.Vector3(2.36,0,1.99);
    const moon=on(2,this.rabbitPad.x,this.rabbitPad.z);
    moon.add(R.pad(2));
    world.rooms[2].add(R.path([[-2.58,1.88],[2.36,1.99],[0,0]],R.tones[2]));
    this.oldBox=new THREE.Box3();
    this.newBox=new THREE.Box3();
    this.pads=[-1,1].map(s=>{
      const mount=on(3,2.39*s,2.14);
      mount.add(R.pad(3));
      const ghost=R.echo();
      ghost.rotation.y=-s*Math.PI/2;
      return {mount,ghost:slot(mount,[R.empty(),ghost],0,'echo')};
    });
    world.rooms[3].add(R.path([[0,0],[-2.39,2.14],[2.39,2.14],[0,0]],R.tones[3]));
    this.imprint=-1;
    // The ceiling plinth is a true reflection through the horizontal plane.
    const inverted=Atelier.group(world.rooms[4],0,5.6,0);
    inverted.scale.y=-1;
    inverted.add(Interior.dais());
    this.high=slot(inverted,[R.crane(),R.empty()],0,'ceiling');
    this.low=slot(world.rooms[4],[R.gravity(),R.empty()]);
    this.direction=slot(world.rooms[4],[R.arrows(1),R.arrows(-1),R.empty()]);
    this.flock=Array.from({length:36},()=>{
      const c=Interior.crane();world.scene.add(c);c.visible=false;return c;
    });
    this.hubVisited=false;
  }

  // All points used by the puzzle rules are in the relevant room's space.
  point(i,x,y,z){
    return new THREE.Vector3(x,y,z).applyMatrix4(this.world.rooms[i].matrixWorld);
  }
  looking(point,threshold=.86){
    this.diff.subVectors(point,this.pos).normalize();
    return this.diff.dot(this.forward)>threshold;
  }
  bell(point,frequency,volume=.135){
    this.diff.subVectors(point,this.pos).normalize();
    const pan=this.forward.x*this.diff.z-this.forward.z*this.diff.x;
    this.play(frequency,volume,2,0,pan);
    this.play(frequency*1.5,volume*.56,2.2,.11,pan);
  }
  reveal(slot,index,margin=0){return this.world.reveal(slot,index,this.pos,margin);}
  watch(s,visible,dt){
    if(s.seen)return;
    s.focus=visible?s.focus+dt:0;
    if(s.focus>=.24){
      s.seen=true;
      this.bell(this.world.centers[s.i],392+s.stage*48,.08);
    }
  }
  release(s){
    if(s.unlocked)return;
    s.unlocked=true;
    this.bell(this.world.centers[s.i],784);
  }

  doors(dt){
    // An inspected obstruction gives way behind the player. Crossing a
    // threshold fixes that doorway until the player has returned safely.
    const w=this.world;
    for(let i=1;i<=4;i++){
      const s=this.wings[i],gate=s.door;
      const front=this.point(i,0,1.87,5.1);
      if(this.room===0&&this.looking(front,.91)&&gate.index>0){
        s.study=(s.study||0)+dt;
        if(s.study>.19&&!s.request){
          s.request=true;
          this.bell(front,329.63);
        }
      }else s.study=0;
      if(s.request&&this.reveal(gate,0,.34)){
        s.request=false;
        this.bell(front,493.88);
      }
      if(this.room===i)s.entered=true;
      if(this.room===0&&s.entered){
        s.departed=true;
        s.entered=false;
      }
      if(s.departed&&!gate.index&&w.gates.filter(g=>g.index===0).length>2&&
          this.reveal(gate,1+(i+s.stage)%3,1.35))s.departed=false;
      this.reveal(s.sign,s.collected?2:(gate.index?0:1));
    }
  }

  // A seed stores one look only. Waiting behind it cannot skip a generation.
  garden(s,dt){
    this.watch(s,this.room===1&&this.looking(this.point(1,0,1.65+s.stage*.33,0),.84),dt);
    if(!s.seen||!this.reveal(this.tree,s.stage+1))return;
    s.stage++;s.focus=0;s.seen=false;
    this.bell(this.point(1,0,2,0),[0,493.88,587.33,659.25][s.stage]);
    if(s.stage===3)this.release(s);
  }

  // Keep the hare on the walkable annulus. When the direct segment would
  // cross the plinth, steer tangent to it until the target is reachable.
  follow(s,dt){
    if(this.room!==2)return;
    const p=this.rabbit.position;
    this.watch(s,this.looking(this.point(2,p.x,.72,p.z),.84),dt);
    if(!s.seen)return;
    const goal=this.local.clone().clampScalar(-3.15,3.15).setY(0);
    const delta=goal.clone().sub(p);
    const distance=delta.length();
    if(distance<1.025)return;
    delta.normalize();
    const radius=p.length(),radial=p.clone().normalize();
    const toward=-radial.dot(delta);
    if(toward>0&&toward*radius<distance&&radius*Math.sqrt(Math.max(0,1-toward*toward))<1.47){
      const side=Math.sign(p.z*goal.x-p.x*goal.z)||1;
      delta.set(radial.z*side,0,-radial.x*side).addScaledVector(radial,(1.55-radius)*.52).normalize();
    }
    const next=p.clone().addScaledVector(delta,Math.min(distance-1,dt*2.61));
    // A swept box covers both poses and every yaw of the mesh and its halo.
    const bound=(box,v)=>box.setFromCenterAndSize(this.point(2,v.x,.74,v.z),new THREE.Vector3(1.8,1.68,1.8));
    bound(this.oldBox,p).union(bound(this.newBox,next));
    if(!this.world.unseen(this.oldBox,this.pos,.04))return;
    p.copy(next);
    this.rabbit.rotation.y=Math.atan2(delta.x,delta.z);
    s.steps=(s.steps||0)+dt;
    if(s.steps>.34){
      s.steps=0;
      this.bell(this.point(2,p.x,.65,p.z),261.63,.037);
    }
    if(p.distanceTo(this.rabbitPad)<1.06)this.release(s);
  }

  // Only one footprint is recorded. The player must stand on the twin print
  // and actually face the echo to complete the circuit.
  mirrors(s,dt){
    if(this.room!==3)return;
    const here=this.pads.findIndex(p=>Math.hypot(this.local.x-p.mount.position.x,this.local.z-p.mount.position.z)<.86);
    if(this.imprint<0&&here>=0){
      this.imprint=here;
      this.bell(this.pos,440);
    }
    if(this.imprint<0)return;
    const old=this.pads[this.imprint];
    const q=old.mount.position;
    const echo=this.point(3,q.x,1.43,q.z);
    if(s.stage===0&&here!==this.imprint&&this.reveal(old.ghost,1,.12)){
      s.stage=1;
      this.bell(echo,554.37);
    }
    this.watch(s,s.stage===1&&here===1-this.imprint&&this.looking(echo,.9),dt);
    if(s.seen)this.release(s);
  }

  // Looking up records the inverted bird. Looking down withdraws it into
  // the ceiling. Looking back up lets it arrive on the unseen lower plinth.
  gravity(s,dt){
    const high=this.point(4,0,3.93,0),low=this.point(4,0,1.13,0);
    if(!s.stage){
      this.watch(s,this.room===4&&this.forward.y>.33&&this.looking(high,.856),dt);
      if(s.seen&&this.reveal(this.direction,1))s.stage=1;
    }
    if(s.stage===1&&this.room===4&&this.forward.y<-.08&&this.looking(low,.83)&&this.reveal(this.high,1)){
      s.stage=2;
      this.bell(high,523.25);
    }
    if(s.stage===2&&this.room===4&&this.forward.y>.35&&this.looking(high,.79)&&
        this.reveal(this.low,1)&&this.reveal(s.bird,1)){
      s.stage=3;
      this.release(s);
    }
  }
  environment(){
    const w=this.world;
    const [hub,garden,hare,echo,ceiling]=this.wings;
    const sky=[ [0,3,1,2][garden.stage],hare.unlocked?0:1,echo.stage?3:2,ceiling.stage>=2?1:3 ];
    for(let j=0;j<4;j++)this.reveal(w.windows[j],sky[j]);
    if(ceiling.stage>=2){
      this.reveal(this.direction,2);
      for(const piece of w.invertible)this.reveal(piece,5,1.35);
    }
    if(hub.collected)this.reveal(this.memory,this.found);
  }

  pickup(s,dt){
    if(s.collected){
      if(s.pickup<.63){
        s.pickup+=dt;
        const f=Math.min(1,s.pickup/.63),crane=s.bird.variants[1];
        crane.position.y=2.61*f;
        crane.scale.setScalar(1-f*f);
        if(f===1){
          crane.visible=false;
          if(s.i&&!this.world.roaming)this.world.exhibits[s.i].controlled=false;
        }
      }
      return;
    }
    if(!s.unlocked)return;
    if(s.cage&&!this.reveal(s.cage,1))return;
    if(!this.reveal(s.bird,1))return;
    s.ready=true;
    if(this.room!==s.i||Math.hypot(this.local.x,this.local.z)>1.68||
        !this.looking(this.point(s.i,0,1.66,0),.58))return;
    s.collected=true;s.pickup=0;
    if(s.i)this.found|=1<<(s.i-1);
    const n=[392,493.88,587.33,659.25,783.99][s.i];
    [1,1.5,2].forEach((f,k)=>this.play(n*f,.21-k*.042,2.5,k*.123));
  }

  guide(dt){
    this.hint-=dt;
    if(this.hint>0)return;
    this.hint=3.9;
    const s=this.wings[this.room];
    let target=this.world.centers[this.room];
    if(s.collected&&this.room){
      target=this.world.centers[0];
    }else if(!this.room&&s.collected){
      const next=this.wings.find(v=>!v.collected);
      if(!next)return;
      target=this.world.centers[next.i];
    }else if(!s.unlocked){
      if(s.i===2){
        const p=s.seen?this.rabbitPad:this.rabbit.position;
        target=this.point(2,p.x,1,p.z);
      }else if(s.i===3){
        const p=this.pads[this.imprint<0?0:1-this.imprint].mount.position;
        target=this.point(3,p.x,1,p.z);
      }
    }
    this.bell(target,659.25,.044);
  }

  finish(dt){
    if(this.finale<0){
      if(this.found!==15||!this.wings[0].collected||this.memory.index!==15||this.room||
          Math.hypot(this.local.x,this.local.z)>2.75||!this.looking(this.point(0,0,1.56,0),.81))return;
      this.finale=0;
      [392,493.88,587.33,783.99,880,987.77,1174.66,1567.98].forEach((f,i)=>this.play(f,.135,4,.44+i*.205));
    }
    if(this.finale>=9)return;
    this.finale+=dt;
    for(const [i,b] of this.flock.entries()){
      const f=(this.finale-(i%9)*.18)/7.2;
      b.visible=f>0&&f<1;
      if(!b.visible)continue;
      const a=i*2.4+f*6.6,r=.28+Math.sin(Math.PI*f)*(2.06+(i%8)*.25);
      b.position.set(r*Math.cos(a),1.39+3.56*f+.15*Math.sin(a*3),r*Math.sin(a));
      b.rotation.set(.26,Math.PI-a,.32*Math.sin(10*a));
      b.scale.setScalar((.15+(i%6)*.03)*Math.min(1,f*9,(1-f)*6));
    }
  }
  update(camera,dt){
    this.pos=camera.position;
    this.room=this.world.wingAt(this.pos);
    if(this.room>=0)this.local.copy(this.pos).applyMatrix4(this.inv[this.room]);
    camera.getWorldDirection(this.forward);
    if(!this.world.roaming)this.doors(dt);
    const [hub,garden,hare,echo,ceiling]=this.wings;
    if(!hub.unlocked){
      this.watch(hub,!this.room&&this.looking(this.point(0,0,1.57,0)),dt);
      if(hub.seen&&this.reveal(hub.cage,1))this.release(hub);
    }
    if(!garden.unlocked)this.garden(garden,dt);
    if(!hare.unlocked)this.follow(hare,dt);
    if(!echo.unlocked)this.mirrors(echo,dt);
    if(!ceiling.unlocked)this.gravity(ceiling,dt);
    for(const s of this.wings)this.pickup(s,dt);
    if(this.world.roaming){
      if(ceiling.stage>=2)this.reveal(this.direction,2);
      return;
    }
    this.environment();
    this.guide(dt);
    this.finish(dt);
  }
}

