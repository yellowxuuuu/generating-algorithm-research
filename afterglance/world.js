// A scene change is a transaction. Test the union of old & new geometry
// (including decorations, shadows and glow sprites), then swap mesh & collider.
class NightMuseum {
  constructor(scene) {
    this.scene=scene;
    this.slots=[];
    this.gates=[];
    this.exhibits=[];
    this.blockers=[];
    this.centers=[];
    this.rooms=[];
    this.entries=[];
    this.windows=[];
    this.invertible=[];
    this.current=new THREE.Frustum();
    this.previous=new THREE.Frustum();
    this.clip=new THREE.Matrix4();
    this.initial=true;
    this.build();
  }

  obstacle(parent,x,z,w,d,enabled=()=>true) {
    const box=new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(x,1,z),new THREE.Vector3(w,2,d));
    parent.updateWorldMatrix(true,false);
    box.applyMatrix4(parent.matrixWorld);
    this.blockers.push({box,enabled});
  }

  slot(mount,variants,index,type,controlled=false) {
    const bounds=new THREE.Box3();
    mount.updateWorldMatrix(true,false);
    for(const piece of variants){
      mount.add(piece);
      piece.visible=false;
      bounds.expandByObject(piece,true);
    }
    // A Sprite's quad always faces the camera. Enclose every orientation.
    mount.traverse(o=>{
      if(!o.isSprite)return;
      const center=o.getWorldPosition(new THREE.Vector3());
      const scale=o.getWorldScale(new THREE.Vector3());
      const rad=Math.hypot(scale.x,scale.y)*.5;
      bounds.union(new THREE.Box3().setFromCenterAndSize(center,new THREE.Vector3().setScalar(rad*2)));
    });
    bounds.expandByScalar(controlled?.045:.2);
    const slot={type,variants,bounds,index,controlled,away:0,delay:.22+Math.random()*.58};
    variants[index].visible=true;
    this.slots.push(slot);
    return slot;
  }

  change(slot,index) {
    slot.variants[slot.index].visible=false;
    slot.index=index;
    slot.variants[index].visible=true;
    slot.delay=2.4+Math.random()*3.5;
    slot.away=0;
  }

  // Puzzle pieces never change the collision hull. They still need both
  // frames clear, but can retreat behind a player standing at an altar.
  reveal(slot,index,position,clearance=0) {
    if(slot.index===index)return true;
    if(!this.unseen(slot.bounds,position,clearance))return false;
    this.change(slot,index);
    return true;
  }

  build() {
    const {group,pi}=Atelier, I=Interior, scene=this.scene;
    const middle=group(scene);
    middle.add(I.room(0));
    const altar=(mount)=>{
      this.rooms.push(mount);
      mount.add(I.dais());
      const plinth=group(mount);
      this.exhibits.push(this.slot(plinth,[0,1,2,3].map(I.exhibit),this.centers.length%4,'exhibit'));
      const pos=mount.getWorldPosition(new THREE.Vector3());
      this.centers.push(pos);
    };
    altar(middle);
    const sides=(wall,initial,shallow=false,invertible=false)=>{
      for(const s of [-1,1]){
        const origin=group(wall,s*3.87,0,0);
        if(shallow){
          this.slot(origin,[0,1,2].map(I.hanging),(initial+(s===1?1:0))%3,'panel');
          continue;
        }
        origin.scale.x=.92;
        const id=(initial+(s===1?2:0))%5;
        const pieces=[0,1,2,3,4].map(I.furniture);
        if(invertible){
          const inverted=I.furniture(id);
          inverted.scale.y=-1;
          inverted.position.y=5.6;
          pieces.push(inverted);
        }
        const slot=this.slot(origin,pieces,id,'alcove',invertible);
        if(invertible)this.invertible.push(slot);
        this.obstacle(origin,0,.52,1.47,1.04,()=>slot.index<4);
        this.obstacle(origin,0,.66,1.48,1.32,()=>slot.index===4);
      }
    };
    for(let i=0;i<4;i++){
      const axis=group(middle,0,0,0,-i*pi/2),entry=group(axis,0,0,-5);
      this.entries.push(entry);
      entry.add(I.portalFrame());
      const reverse=group(entry,0,0,0,pi);
      reverse.add(I.portalFrame());
      sides(entry,i,i%2===1);
      const gate=this.slot(entry,[new THREE.Group(),I.closed(1),I.closed(2),I.closed(3)],i%2?i:0,'gate');
      this.gates.push(gate);
      this.obstacle(entry,0,.34,4.72,1.26,()=>gate.index!==0);
      for(const s of [-1,1]){
        this.obstacle(entry,s*3.61,0,2.8,1.04);
        this.obstacle(entry,s*2.93,0,.3,1.4);
      }
      const wing=group(axis,0,0,-10);
      wing.add(I.room(i+1));
      altar(wing);
      sides(reverse,i+2,false,i===3);
      for(let k=-1;k<=1;k++){
        const anchor=group(wing,0,0,0,k*pi/2);
        const wall=group(anchor,0,0,-5);
        wall.add(I.wall(i+1));
        const ids=k===0?[i,(i+2)%4,4,i+5]:[4,i+5,(i+1)%4,5+(i+3)%4];
        const view=this.slot(wall,ids.map(I.feature),k<=0?0:1,'wall');
        if(k===0)this.windows.push(view);
        this.obstacle(wall,0,.34,10,1.34);
        sides(wall,i+3+k,k!==0,i===3);
      }
    }
  }

  // Current and previous *rendered* camera poses, with some overscan for
  // fast turns. A near-player exclusion also applies when looking up/down.
  observe(camera) {
    this.previous.copy(this.current);
    camera.updateMatrixWorld();
    this.clip.copy(camera.projectionMatrix);
    this.clip.elements[0]*=.91;
    this.clip.elements[5]*=.91;
    this.clip.multiply(camera.matrixWorldInverse);
    this.current.setFromProjectionMatrix(this.clip);
    if(this.initial){
      this.previous.copy(this.current);
      this.initial=false;
    }
  }
  unseen(box,pos,clearance=1.35) {
    if(this.current.intersectsBox(box)||this.previous.intersectsBox(box))return false;
    const dx=Math.max(0,pos.x-box.max.x,box.min.x-pos.x);
    const dz=Math.max(0,pos.z-box.max.z,box.min.z-pos.z);
    return dx*dx+dz*dz>clearance*clearance;
  }
  wingAt(pos) {
    if(pos.z< -4.25)return 1;
    if(pos.x> 4.25)return 2;
    if(pos.z> 4.25)return 3;
    if(pos.x< -4.25)return 4;
    return 0;
  }
  update(camera,dt,locked) {
    const pos=camera.position;
    this.observe(camera);
    for(const slot of this.slots) {
      if(slot.controlled||slot===this.exhibits[locked])continue;
      if(!this.unseen(slot.bounds,pos)){
        slot.away=0;
        slot.delay=Math.min(slot.delay,slot.type==='gate'?.26:.16+dt);
        continue;
      }
      slot.away+=dt;
      if(slot.away<slot.delay)continue;
      let next=(slot.index+1+Math.floor(Math.random()*(slot.variants.length-1)))%slot.variants.length;
      if(slot.type==='gate'){
        const wing=this.gates.indexOf(slot)+1;
        if(locked===wing||this.wingAt(pos)===wing)continue;
        if(slot.index!==0) next=0;
        else if(this.gates.filter(g=>g.index===0).length<=2) continue;
      }
      this.change(slot,next);
    }
  }

  move(p,dx,dz) {
    // Resolve by axis so glancing into a door jamb slides along it.
    for(const [axis,delta] of [['x',dx],['z',dz]]) {
      p[axis]+=delta;
      for(const {box,enabled} of this.blockers){
        if(!enabled())continue;
        const x=Math.max(box.min.x-p.x,0,p.x-box.max.x);
        const z=Math.max(box.min.z-p.z,0,p.z-box.max.z);
        if(x*x+z*z<.24*.24){
          p[axis]-=delta;
          break;
        }
      }
    }
    for(const center of this.centers){
      const x=p.x-center.x,z=p.z-center.z;
      const d=Math.hypot(x,z);
      if(d<1.09){
        p.x=center.x+x/d*1.09;
        p.z=center.z+z/d*1.09;
      }
    }
  }
}
