// The lattice is an address system, not a floor plan. Edges are shared by
// both neighbours. Missing edges merge cells into halls. An interval removed
// from an edge creates a passage at that exact position, on both sides.
const Drift=(()=>{
  const T=THREE,A=Architecture,{pi,tau,group}=Atelier;
  const rand=Math.random, pick=a=>a[Math.floor(rand()*a.length)];
  const between=(a,b)=>a+(b-a)*rand();
  const key=(x,z)=>x+','+z;
  const box=(x,y,z,w,h,d)=>new T.Box3().setFromCenterAndSize(
    new T.Vector3(x,y,z),new T.Vector3(w,h,d));
  const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
  const black=0x111d2d;
  const at=v=>Math.round(v/10);

  class Drift extends NightMuseum {
    build(){} // Stream components instead of constructing the original cross.
    constructor(scene,play){
      super(scene);
      this.roaming=true;
      this.scene.background=new T.Color(black);
      this.play=play;
      this.cells=new Map();this.edges=new Map();
      this.pos=new T.Vector3(0,1.62,4.17);
      this.dir=new T.Vector3(0,0,-1);
      this.time=0;this.beat=0;this.lastStep=0;
      this.heard=[];this.still=0;
      this.stats={links:0,rewrites:0,visits:0,processions:0,tides:0,transits:0};
      this.sense={hour:2,open:.5,clock:false,moon:false};
      this.minute=0;
      this.visitor={mesh:A.pilgrim(),cell:null,seen:false,next:4.2};
      this.visitor.mesh.visible=false;scene.add(this.visitor.mesh);
      this.gaze=0;this.roof=0;this.lastDirection=-1;
      this.home='';
      this.stream(0,0);
      // Five independent, portable exhibits. Their addresses are chosen from
      // the live graph; a forgotten address carries no persistent room data.
      const fringe=[...this.cells.values()].filter(c=>Math.hypot(c.x,c.z)>0&&Math.hypot(c.x,c.z)<=2);
      this.sites=[];
      for(let i=0;i<5;i++){
        const cell=i?fringe.splice(Math.floor(rand()*fringe.length),1)[0]:this.cell(0,0);
        const root=group(scene,cell.x*10,0,cell.z*10);
        root.add(Interior.dais());cell.site=i;
        this.rooms.push(root);this.centers.push(root.position.clone());this.sites.push(cell);
      }
      this.events=new Almanac(this,play);
      this.dial=this.slot(group(this.rooms[0]),[0,1,2,3].map(A.orrery),2,'dial',true);
      this.bundles=this.rooms.map(root=>this.slots.filter(s=>{
        let p=s.variants[0];while(p&&p!==root)p=p.parent;
        return !!p;
      }));
      this.stream(0,0,true);
    }
    cell(x,z){return this.cells.get(key(x,z));}
    wingAt(pos){return this.cell(at(pos.x),at(pos.z))?.site??-1;}

    // Sample the next hour from visible materials and audible sources. The
    // associated surface gets its own light/material, never a global relight.
    hour(){
      const s=this.sense;
      if(s.clock)return s.hour;
      if(rand()<(s.moon?.72:.4))return s.hour;
      if(rand()<.36)return Math.floor(this.minute/12)%4;
      if(rand()<.63)return (s.hour+1)%4;
      return Math.floor(rand()*4);
    }
    newCell(x,z){
      const c={x,z,edges:[],site:-1,hour:this.hour(),deck:null,parts:[],entered:0,
        box:box(x*10,2.8,z*10,10.08,5.8,10.08),soundUntil:0};
      if(!x&&!z)c.hour=2;
      this.cells.set(key(x,z),c);
      return c;
    }
    connect(a,b,east){
      const x=5*(a.x+b.x),z=5*(a.z+b.z);
      const name=key(x,z);
      if(this.edges.has(name))return;
      const e={x,z,a,b,east,name,root:null,next:between(.38,3.2),noticed:false,
        box:box(x,2.8,z,east?4.6:12.4,6.3,east?12.4:4.6)};
      this.edges.set(name,e);a.edges.push(e);b.edges.push(e);
      this.plan(e,Math.abs(x)+Math.abs(z)===5);
      if(!this.events&&x===0&&Math.abs(z)===5)this.plan(e,true,z<0?'arch':'open');
    }
    // A recipe is continuous data, independent from the meshes. Progress
    // through the generator is never tied to particular room numbers.
    plan(e,open=false,force){
      const u=rand(),s=this.sense;
      e.hour=this.hour();
      e.clock=rand()<.27;e.minute=Math.floor(this.minute)%12;
      e.marks=[];
      e.style=force||(u<.235&&!open?'wall':u<.43?'arch':u<.57?'colonnade':
        u<.65+s.open*.13?'open':'cut');
      if(e.style==='wall'&&!this.safeCut(e))e.style='cut';
      e.holes=[];
      if(e.style==='arch')e.holes=[[-2.18,2.18]];
      if(e.style==='open'||e.style==='transit')e.holes=[[-4.79,4.79]];
      if(e.style==='cut'){
        const r=between(.94,2.93),x=between(-4.5+r,4.5-r);
        e.holes=[[x-r,x+r]];
        if(x-r>-.36&&rand()<.63)e.holes.unshift([-4.29,between(-2.68,-1.65)]);
        if(x+r<.36&&rand()<.63)e.holes.push([between(1.68,2.68),4.29]);
      }
      if(e.style==='colonnade'){
        const n=pick([2,3,4]),d=10/n;
        for(let i=0;i<n;i++)e.holes.push([-5+d*i+.43,-5+d*(i+1)-.43]);
      }
      e.solid=[];
      let start=-5;
      for(const [left,right] of e.holes){
        if(left>start)e.solid.push([start,left]);start=right;
      }
      if(start<5)e.solid.push([start,5]);
      e.window=e.style==='wall'||(e.style==='cut'&&rand()<.46);
      e.next=this.time+between(2,7);
      if(e.root)this.drawEdge(e);
    }
    drawEdge(e){
      const g=e.root;
      g.clear();
      const h=e.hour;
      if(e.style==='transit')g.add(A.planet(h));
      else if(e.style==='arch'){
        for(const s of [-1,1]){
          const face=group(g,0,0,0,s===1?0:pi);
          face.add(Interior.portalFrame());
          for(const d of [-1,1]){
            const obj=e.clock&&d<0?A.clock(h,e.minute):Interior.furniture(pick([0,1,2,3,4]));
            if(e.clock&&d<0)e.marks.push({side:s,at:d*3.82*s,kind:'clock'});
            A.put(face,obj,d*3.82,0,0,0,.89,1,.82);
          }
        }
      }else if(e.style==='colonnade'){
        for(const [a,b] of e.solid)A.put(g,A.pillar(h),(a+b)/2,0,0);
      }else if(e.style!=='open'){
        for(const [a,b] of e.solid){
          const mid=(a+b)/2,len=b-a;
          A.put(g,A.span(h),mid,0,0,0,len);
          if(len<1.12)continue;
          const count=len>6?3:1,width=len/count;
          for(let j=0;j<count;j++){
            const offset=a+width*(j+.5);
            for(const sign of [-1,1]){
              const yaw=sign>0?0:pi;
              if(e.window&&width>2.35&&(count===1||j===1)){
                e.marks.push({side:sign,at:offset,kind:'moon'});
                A.put(g,Interior.feature(h),offset,0,0,yaw,(width-.12)/5.5);
              }else if(width>2.43&&rand()<.44){
                A.put(g,Interior.feature(pick([4,5+h])),offset,0,.046*sign,yaw,(width-.16)/5.5);
              }else{
                const type=e.clock?2:pick([0,1,2]);
                if(type===2)e.marks.push({side:sign,at:offset,kind:'clock'});
                A.put(g,type===2?A.clock(h,e.minute):Interior.hanging(type),offset,0,.061*sign,yaw,Math.min(1.4,width/1.6));
              }
            }
            if(j)A.put(g,A.pillar(h),a+j*width,0,0,0,.57,1,.57);
          }
        }
        for(const [a,b] of e.holes){
          for(const side of [a,b])A.put(g,A.pillar(h),side+(side===a?-.18:.18),0,0,0,.48,1,.48);
          const beam=A.span(h);
          A.put(g,beam,(a+b)/2,4.36,0,0,b-a,.219,1.18);
        }
      }
      g.traverse(o=>{if(o.isSprite&&o.scale.x>1.85)o.scale.setScalar(1.85);});A.light(g,h);
    }

    // Each component owns its blockers. The collision update and rendered
    // change are committed together, with the same protected area.
    atom(c,x,z,width,height,y,kind,angle=0){
      const root=group(c.deck,x,0,z,angle);
      const a={root,kind,x:x+c.x*10,z:z+c.z*10,box:box(x+c.x*10,y,z+c.z*10,width,height,width),
        next:this.time+between(.5,6),noticed:false,blocks:false};
      c.parts.push(a);this.recast(c,a);
    }
    recast(c,a){
      const g=a.root,h=this.hour();
      g.clear();a.blocks=false;a.hour=h;a.inverted=false;
      if(a.kind==='floor'){
        if(rand()<.78)A.put(g,A.floor(h),0,0,0,pick([0,pi/4]),between(.7,1.1),1,between(.78,1.1));
      }else if(a.kind==='lamp'){
        const n=pick([1,3,5,7]),r=n===1?0:between(.7,1.74);
        for(let j=0;j<n;j++){
          const t=j*tau/n;
          A.put(g,A.pendant(h),Math.sin(t)*r,5.6,Math.cos(t)*r,t,.87,between(.69,1.4),.87);
        }
      }else if(a.kind==='island'){
        // Independently sampled interior dividers leave a clear aisle
        // around the centre and along the whole perimeter.
        const u=rand();
        if(u<.22){
          g.add(A.pillar(h));a.blocks=.41;
        }else if(u<.54){
          const r=between(.61,1.07);
          A.put(g,A.span(h),0,0,0,0,r*2,between(.34,1),.86);
          a.blocks=r;
        }else if(u<.82){
          const obj=Interior.furniture(pick([0,1,2,3]));
          A.put(g,obj,0,0,-.39,0,.76,.87,.66);
          A.put(g,A.span(h),0,0,-.43,0,1.5,.81,.7);
          a.blocks=.92;
        }
      }else if(a.kind==='sky'){
        if(this.tideUntil>this.time||c.site===4&&this.events.wings[4].stage>=2){
          a.inverted=true;
          for(let j=0;j<7;j++){
            const t=rand()*tau;
            A.put(g,A.fish(h),Math.sin(t)*between(.15,1.04),between(2.3,4.76),Math.cos(t)*.87,t);
          }
        }else if(rand()<.46)A.put(g,A.pendant(h),0,5.6,0,0,.54,between(.6,1.6),.54);
      }
      g.traverse(o=>{if(o.isSprite&&o.scale.x>1.85)o.scale.setScalar(1.85);});A.light(g,h);
      a.next=this.time+between(3,9);
    }
    drawCell(c){
      const deck=c.deck=group(this.scene,c.x*10,0,c.z*10);
      if(c.site===0){
        deck.add(Interior.room(0));
      }else{
        deck.add(A.deck());
        this.atom(c,0,0,7.6,.1,.035,'floor');
        if(c.site!==4)this.atom(c,0,0,7.4,5.36,4.69,'lamp');
      }
      for(const x of [-1,1])for(const z of [-1,1]){
        if(c.site===-1)this.atom(c,x*2.36,z*2.36,3.48,5.78,2.81,'island',pick([0,1,2,3])*pi/2);
        this.atom(c,x*2.69,z*2.69,3.96,5.37,4.21,'sky');
      }
      A.light(deck.children[0],c.hour);
    }
    // A ring of spare addresses beyond the fog lets us add and forget
    // graph nodes without ever replacing a visible mesh at a chunk seam.
    stream(x,z,realize=false){
      for(const [k,c] of this.cells){
        if(Math.max(Math.abs(c.x-x),Math.abs(c.z-z))<=3)continue;
        if(c.deck)this.scene.remove(c.deck);
        for(const e of c.edges){
          if(e.root)this.scene.remove(e.root);
          const n=e.a===c?e.b:e.a;
          n.edges=n.edges.filter(v=>v!==e);
          this.edges.delete(e.name);
        }
        this.cells.delete(k);
      }
      for(let i=x-3;i<=x+3;i++)for(let j=z-3;j<=z+3;j++)
        if(!this.cell(i,j))this.newCell(i,j);
      for(const c of this.cells.values()){
        const right=this.cell(c.x+1,c.z),down=this.cell(c.x,c.z+1);
        if(right)this.connect(c,right,true);
        if(down)this.connect(c,down,false);
      }
      if(!realize)return;
      this.home=key(x,z);
      if(this.events)this.relocate(x,z);
      for(const c of this.cells.values())if(!c.deck)this.drawCell(c);
      for(const e of this.edges.values())if(!e.root){
        e.root=group(this.scene,e.x,0,e.z,e.east?pi/2:0);this.drawEdge(e);
      }
    }
    relocate(x,z){
      for(let i=0;i<5;i++){
        const old=this.sites[i];
        if(this.cell(old.x,old.z)===old)continue;
        const options=[...this.cells.values()].filter(c=>!c.deck&&c.site<0&&Math.abs(c.x-x)+Math.abs(c.z-z)<=5);
        if(!options.length)continue;
        const dest=pick(options),delta=new T.Vector3((dest.x-old.x)*10,0,(dest.z-old.z)*10);
        this.rooms[i].position.add(delta);
        this.centers[i].add(delta);
        this.rooms[i].updateMatrixWorld(true);
        this.events.inv[i].copy(this.rooms[i].matrixWorld).invert();
        for(const s of this.bundles[i])s.bounds.translate(delta);
        dest.site=i;this.sites[i]=dest;
      }
      if(this.visitor.cell&&!this.cells.has(key(this.visitor.cell.x,this.visitor.cell.z))){
        this.visitor.mesh.visible=false;this.visitor.cell=null;
      }
    }
    safeCut(e){
      // A detour via distant nodes might disappear on the very next step.
      // Maintain connectivity in every overlapping 3x3 neighbourhood. Edges
      // yet to be sampled count as open; their own close will be checked too.
      const x=e.a.x,z=e.a.z,bx=e.b.x,bz=e.b.z;
      for(let l=bx-2;l<=x;l++)for(let t=bz-2;t<=z;t++){
        const visited=new Set([key(x,z)]);
        const queue=[[x,z]];
        for(const [cx,cz] of queue){
          for(const [dx,dz] of dirs){
            const nx=cx+dx,nz=cz+dz,id=key(nx,nz);
            if(nx<l||nx>l+2||nz<t||nz>t+2||visited.has(id))continue;
            const edge=this.edges.get(key(cx*10+dx*5,cz*10+dz*5));
            if(edge===e||edge?.style==='wall')continue;
            visited.add(id);queue.push([nx,nz]);
          }
        }
        if(!visited.has(key(bx,bz)))return false;
      }
      return true;
    }
    // Rays represent the part of the scene used to condition the sampler.
    // Occluded walls do not vote. Safety uses the conservative frusta, not
    // these few samples, so a thin visible sliver can never be rewritten.
    trace(x,z,dx,dz){
      let i=at(x),j=at(z),distance=0;
      const c0=this.cell(i,j);
      let last=c0;
      for(let n=0;n<7;n++){
        const tx=dx?((i+Math.sign(dx)*.5)*10-x)/dx:Infinity;
        const tz=dz?((j+Math.sign(dz)*.5)*10-z)/dz:Infinity;
        const east=tx<tz;
        distance=Math.min(tx,tz);
        if(distance>23.5)break;
        const ex=i*10+(east?Math.sign(dx)*5:0),ez=j*10+(east?0:Math.sign(dz)*5);
        const edge=this.edges.get(key(ex,ez));
        if(!edge)break;
        const side=east?ez-(z+distance*dz):x+distance*dx-ex;
        if(!edge.holes.some(([l,r])=>side>l&&side<r))return {edge,distance,last,side};
        if(east)i+=Math.sign(dx);else j+=Math.sign(dz);
        last=this.cell(i,j);
      }
      return {edge:null,distance:24,last,side:0};
    }
    sample(camera){
      const votes=[0,0,0,0];
      let space=0,clock=null,moon=false;
      const angle=Math.atan2(this.dir.x,this.dir.z);
      const half=Math.atan(Math.tan(camera.fov*pi/360)*camera.aspect);
      const here=this.cell(at(this.pos.x),at(this.pos.z));
      votes[here.hour]=1;
      if(Math.abs(this.dir.y)<.75)for(let j=-5;j<=5;j++){
        const a=angle+j*half*.17;
        const hit=this.trace(this.pos.x,this.pos.z,Math.sin(a),Math.cos(a));
        const e=hit.edge;
        space+=Math.min(1,hit.distance/16);
        if(!e){votes[hit.last.hour]++;continue;}
        votes[e.hour]+=j===0?4:1;
        if(Math.abs(j)<=2){
          const side=Math.sign(e.east?this.pos.x-e.x:this.pos.z-e.z);
          const height=this.pos.y+hit.distance*this.dir.y/Math.hypot(this.dir.x,this.dir.z);
          for(const m of e.marks){
            if(m.side!==side||Math.abs(m.at-hit.side)>1.05)continue;
            if(m.kind==='clock'&&Math.abs(height-2.9)<1.53)clock=e;
            if(m.kind==='moon'&&height>=.3&&height<4.6)moon=e;
          }
        }
      }
      for(const source of this.heard)votes[source.hour]+=2;
      const hour=clock?clock.hour:votes.indexOf(Math.max(...votes));
      // A timepiece in view pins local time. The next unseen clock inherits
      // both hands; once unseen again the museum's accelerated day resumes.
      if(clock)this.minute=12*hour+clock.minute;
      this.sense={hour,open:space/11,clock,moon};
    }
    // A source has an address and a duration. Hearing it commits its cell
    // and connecting walls until the last decay, even behind the listener.
    ring(c,pitch,volume=.086,duration=2){
      const dx=c.x*10-this.pos.x,dz=c.z*10-this.pos.z,d=Math.hypot(dx,dz);
      const pan=T.MathUtils.clamp((this.dir.x*dz-this.dir.z*dx)/Math.max(1,d),-1,1);
      this.play(pitch,volume,duration,0,pan);
      c.soundUntil=Math.max(c.soundUntil,this.time+duration);
      if(!this.heard.includes(c))this.heard.push(c);
    }
    pilgrim(here){
      const actor=this.visitor;
      if(actor.cell){
        const p=actor.mesh.position;
        if(!this.unseen(box(p.x,1.2,p.z,3.3,3.8,3.3),this.pos,.55)){
          if(this.current.containsPoint(new T.Vector3(p.x,1.6,p.z)))actor.seen=true;
          return;
        }
        if(actor.cell.soundUntil>this.time)return;
      }
      if(this.time<actor.next)return;
      // Follow the acoustic path, one traversable edge at a time.
      const from=actor.cell||here;
      const exits=from.edges.filter(e=>e.holes.length).map(e=>e.a===from?e.b:e.a);
      const possible=exits.filter(c=>c!==here&&c.site!==2&&c.site!==3&&
        Math.hypot(c.x-here.x,c.z-here.z)<2.8&&
        this.unseen(box(c.x*10,1.4,c.z*10+1.91,3.6,4.3,3.8),this.pos));
      if(!possible.length){
        if(actor.seen){actor.mesh.visible=false;actor.cell=null;actor.seen=false;actor.next=this.time+5;}
        return;
      }
      const to=pick(possible);
      actor.cell=to;actor.seen=false;actor.mesh.visible=true;
      actor.mesh.position.set(to.x*10,0,to.z*10+1.91);
      actor.mesh.rotation.y=Math.atan2(this.pos.x-to.x*10,this.pos.z-actor.mesh.position.z);
      actor.next=this.time+between(3.7,7);
      this.ring(to,146.83,.105,2.1);
      this.ring(to,220,.056,1.5);
      this.stats.visits++;
    }
    ritual(here,dt){
      const moon=this.sense.moon;
      if(moon&&moon===this.lastMoon)this.moonTime+=dt;
      else {this.moonTime=0;this.lastMoon=moon;}
      if(this.moonTime>1.45&&!this.borrowed){
        this.borrowed=moon;
        this.play(987.77,.083,1.8);
      }
      const frame=this.borrowed;
      if(frame){
        if(this.edges.get(frame.name)!==frame)this.borrowed=null;
        else if(this.mutable(frame)){
          this.plan(frame,true,'transit');
          frame.next=this.time+36;
          this.ring(frame.a,246.94,.11,3.1);
          this.stats.transits++;this.borrowed=null;this.moonTime=0;
        }
      }
      if(this.dir.y>.78){
        this.roof+=dt;
        if(this.roof>1.36&&!this.tideArmed){
          this.tideArmed=true;
          this.ring(here,1174.66,.083,1.45);
        }
      }else this.roof=0;
      if(this.tideArmed&&this.dir.y<-.54){
        this.tideArmed=false;this.tideUntil=this.time+24;this.stats.tides++;
        for(const c of this.cells.values())for(const a of c.parts)if(a.kind==='sky')a.next=0;
      }
      const i=Math.abs(this.dir.x)>Math.abs(this.dir.z)?(this.dir.x>0?1:3):(this.dir.z>0?2:0);
      const [dx,dz]=dirs[i];
      const aligned=this.dir.x*dx+this.dir.z*dz>.965;
      // Hold a long view. The next unseen axis borrows its vanishing point,
      // cutting several successive portals through whatever walls are there.
      if(!this.pending){
        this.gaze=aligned&&i===this.lastDirection&&this.still>0.45?this.gaze+dt:0;
        this.lastDirection=i;
        if(this.gaze>2.6){
          this.pending={x:here.x,z:here.z,dx,dz};
          this.gaze=0;
          this.play(329.63,.072,1.8);
        }
      }
      if(this.pending){
        const p=this.pending;
        if(p.x!==here.x||p.z!==here.z){this.pending=null;return;}
        const row=[.5,1.5,2.5].map(k=>this.edges.get(key(10*(p.x-p.dx*k),10*(p.z-p.dz*k))));
        // Standing in the first opening pins that seam. Continue its aisle
        // beyond the player, leaving both the opening and its sight lines intact.
        if(!this.mutable(row[0])&&row[0].holes.some(([a,b])=>a<0&&b>0))row.shift();
        if(row.every(e=>e&&e.style!=='transit'&&this.mutable(e))){
          for(const e of row){this.plan(e,true,'arch');e.next=this.time+13;}
          this.pending=null;this.stats.processions++;
          this.ring(this.cell(p.x-p.dx,p.z-p.dz),523.25,.1);
        }
      }
    }
    mutable(e){
      return this.time>=Math.max(e.a.soundUntil,e.b.soundUntil)&&this.unseen(e.box,this.pos);
    }

    resample(){
      const now=this.time;
      let work=0;
      for(const e of this.edges.values()){
        if(Math.hypot(e.x-this.pos.x,e.z-this.pos.z)>22)continue;
        if(e===this.borrowed||e.style==='transit'&&this.time<e.next)continue;
        if(!this.mutable(e)){
          if(this.current.intersectsBox(e.box))e.noticed=true;
          continue;
        }
        if(e.noticed){
          e.noticed=false;
          if(e.next<now+8)e.next=Math.min(e.next,now+between(.25,1.5));
        }
        if(e.next>now||work>=2)continue;
        this.plan(e);
        this.stats.links++;work++;
      }
      for(const c of this.cells.values()){
        if(c.soundUntil>now||Math.hypot(c.x*10-this.pos.x,c.z*10-this.pos.z)>20)continue;
        for(const a of c.parts){
          const sky=a.kind==='sky';
          if(!this.unseen(a.box,this.pos,sky||a.kind==='lamp'?0:1.1)){
            a.noticed=true;continue;
          }
          if(a.noticed){a.noticed=false;a.next=Math.min(a.next,now+between(.11,.84));}
          if(a.next>now||work>=6)continue;
          this.recast(c,a);
          work++;this.stats.rewrites++;
        }
      }
    }

    update(camera,dt){
      this.time+=dt;
      if(!this.sense.clock)this.minute=(this.minute+dt*.82)%48;
      const distance=this.pos.distanceTo(camera.position);
      this.still=distance<.002?this.still+dt:0;
      this.lastStep+=distance;
      this.pos.copy(camera.position);
      camera.getWorldDirection(this.dir);
      this.observe(camera);
      const x=at(this.pos.x),z=at(this.pos.z);
      if(this.home!==key(x,z))this.stream(x,z,true);
      const here=this.cell(x,z);
      this.events.update(camera,dt);
      this.heard=this.heard.filter(c=>c.soundUntil>this.time);
      if(this.lastStep>.98){
        this.lastStep=0;
        const soft=here.parts.some(a=>a.kind==='floor'&&a.root.children.length)&&Math.hypot(this.pos.x-x*10,this.pos.z-z*10)<2.3;
        this.play(soft?71:104,soft?.044:.065,soft?.115:.195);
      }
      if(this.beat<=this.time){
        this.beat=this.time+.128;
        this.sample(camera);
        if(this.sites[0].soundUntil<=this.time)this.reveal(this.dial,this.sense.hour,this.pos);
        this.resample();
        this.pilgrim(here);
        if(this.sense.clock&&this.time>=(this.tick||0)){
          this.play(880,.034,.079);
          this.tick=this.time+.92;
        }
      }
      this.ritual(here,dt);
      this.cull(here);
    }

    // Clip the angular interval of each portal against every earlier opening
    // on that ray. This only skips draw calls. Perception still uses both full
    // frusta, including all the occluded space between these openings.
    cull(here){
      for(const c of this.cells.values())c.deck.visible=false;
      for(const e of this.edges.values())e.root.visible=false;
      const visit=(c,start,end)=>{
        c.deck.visible=true;
        for(const e of c.edges){
          if(!this.current.intersectsBox(e.box))continue;
          e.root.visible=true;
          const n=e.a===c?e.b:e.a;
          if(Math.abs(n.x-here.x)+Math.abs(n.z-here.z)<=
              Math.abs(c.x-here.x)+Math.abs(c.z-here.z))continue;
          if(!this.current.intersectsBox(n.box))continue;
          const normal=e.east?e.x-this.pos.x:e.z-this.pos.z;
          const lateral=e.east?this.pos.z-e.z:e.x-this.pos.x;
          // Work in a local basis whose positive normal faces the neighbour.
          const yaw=e.east?(normal>0?pi/2:-pi/2):(normal>0?0:pi);
          for(const [l,r] of e.holes){
            if(Math.abs(normal)<.05){visit(n,start,end);break;}
            const a=yaw+Math.atan((l+lateral-.38)/normal);
            const b=yaw+Math.atan((r+lateral+.38)/normal);
            const shift=start===-Infinity?0:tau*Math.round(((start+end)-(a+b))/(2*tau));
            const lo=Math.max(start,Math.min(a,b)+shift);
            const hi=Math.min(end,Math.max(a,b)+shift);
            if(hi>=lo)visit(n,lo,hi);
          }
        }
      };
      visit(here,-Infinity,Infinity);
    }

    blocked(x,z){
      const c=this.cell(at(x),at(z));
      if(!c)return true;
      if(c.site>=0&&Math.hypot(x-10*c.x,z-10*c.z)<1.09)return true;
      for(const a of c.parts)if(a.blocks&&Math.hypot(x-a.x,z-a.z)<a.blocks+.246)return true;
      for(const e of c.edges){
        const u=e.east?e.z-z:x-e.x;
        const d=Math.abs(e.east?x-e.x:z-e.z);
        const depth=e.style==='arch'?(Math.abs(u)>3.06?1.32:.62):e.style==='colonnade'?.42:.95;
        if(d<depth+.24&&!e.holes.some(([l,r])=>u>l+.24&&u<r-.24))return true;
      }
      return false;
    }
    move(p,dx,dz){
      if(!this.blocked(p.x+dx,p.z))p.x+=dx;
      if(!this.blocked(p.x,p.z+dz))p.z+=dz;
    }
  }
  return Drift;
})();


