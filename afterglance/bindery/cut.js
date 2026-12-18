// A world is a union of convex solids. Clip the collision hull and every
// surface fragment by exactly the same half-space, then seal the new ends.
const Manifold=(()=>{
  const T=THREE,V=T.Vector3,EPS=1e-8, cell=.78, cushion=1.39;
  const {min,max,abs,floor,ceil}=Math;
  const coord=(v,i)=>i===0?v.x:i===1?v.y:v.z;
  const distance=(v,p)=>p.n.dot(v)+p.d;
  const face=(loop,n,kind)=>({loop,n,d:-n.dot(loop[0]),kind});
  const axes=[new V(1,0,0),new V(0,1,0),new V(0,0,1)];

  function crop(loop,plane,rim){
    let a=loop[loop.length-1],sa=distance(a,plane);
    const result=[];
    for(const b of loop){
      let sb=distance(b,plane);
      if(abs(sb)<EPS)sb=0;
      if(abs(sa)<EPS)sa=0;
      if(sa*sb<0){
        const v=a.clone().lerp(b,sa/(sa-sb));
        result.push(v);
        if(rim)rim.push(v);
      }
      if(sb>=0)result.push(b);
      if(sb===0&&rim)rim.push(b);
      a=b;sa=sb;
    }
    return result;
  }
  // Upper bound on a fragment's diameter = sqrt(3) * cell < cushion.
  // A cut can therefore never change even the triangulation of a visible face.
  function dice(loop,out){
    if(loop.length<3)return;
    let axis=-1,span=cell,mid;
    for(let k=0;k<3;k++){
      let lo=Infinity,hi=-Infinity;
      for(const v of loop){
        const t=coord(v,k);
        if(t<lo)lo=t;
        if(t>hi)hi=t;
      }
      if(hi-lo>span){span=hi-lo;axis=k;mid=(hi+lo)/2;}
    }
    if(axis<0){out.push(loop);return;}
    const n=axes[axis];
    dice(crop(loop,{n,d:-mid}),out);
    dice(crop(loop,{n:n.clone().negate(),d:mid}),out);
  }
  function bounds(faces){
    const box=new T.Box3();
    for(const f of faces)for(const v of f.loop)box.expandByPoint(v);
    return box;
  }
  function solid(box){
    const {c,s,x,y,z,w,h,l,kind}=box;
    const center=new V(x,y,z),a=new V(c,0,s),b=axes[1],e=new V(-s,0,c);
    const dirs=[a,b,e],half=[w/2,h/2,l/2];
    const faces=[];
    for(let i=0;i<3;i++)for(const sign of [-1,1]){
      const u=(i+1)%3,v=(i+2)%3;
      const n=dirs[i].clone().multiplyScalar(sign);
      const point=center.clone().addScaledVector(n,half[i]);
      faces.push(face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([p,q])=>
        point.clone().addScaledVector(dirs[u],p*half[u]).addScaledVector(dirs[v],q*half[v]*sign)),n,kind));
    }
    return {faces,box:bounds(faces),c,s,style:box.style};
  }
  function seal(rim,plane){
    const ring=[];
    for(const v of rim)if(!ring.some(p=>p.distanceToSquared(v)<1e-14))ring.push(v);
    if(ring.length<3)return;
    const center=new V();
    for(const v of ring)center.add(v);
    center.multiplyScalar(1/ring.length);
    const n=plane.n.clone().negate(),a=ring[0].clone().sub(center).normalize();
    const b=new V().crossVectors(n,a);
    const angle=v=>Math.atan2(b.dot(v)-b.dot(center),a.dot(v)-a.dot(center));
    ring.sort((p,q)=>angle(p)-angle(q));
    // Cut timber, cut books and cut plaster all reveal the same brass seam.
    return face(ring,n,Plan.finish.cut);
  }
  function clip(body,plane){
    const {n}=plane,{min:lo,max:hi}=body.box;
    const x=n.x>=0,y=n.y>=0,z=n.z>=0;
    if((x?lo.x:hi.x)*n.x+(y?lo.y:hi.y)*n.y+(z?lo.z:hi.z)*n.z+plane.d>=-EPS)return body;
    if((x?hi.x:lo.x)*n.x+(y?hi.y:lo.y)*n.y+(z?hi.z:lo.z)*n.z+plane.d<=EPS)return null;
    const faces=[],rim=[];
    let hasInside=false,hasOutside=false;
    for(const f of body.faces){
      const cut=crop(f.loop,plane,rim);
      if(cut.length<3){hasOutside=true;continue;}
      if(cut.some(p=>distance(p,plane)>EPS))hasInside=true;
      if(!f.loop.some(p=>distance(p,plane)<-EPS)){faces.push(f);continue;}
      hasOutside=true;
      const next=face(cut,f.n,f.kind);
      if(f.pieces)next.pieces=f.pieces.map(loop=>crop(loop,plane)).filter(loop=>loop.length>2);
      faces.push(next);
    }
    if(!hasInside)return null;
    if(!hasOutside)return body;
    const cap=seal(rim,plane);
    if(cap)faces.push(cap);
    return {faces,box:bounds(faces),c:body.c,s:body.s,style:body.style};
  }

  // Batch triangles with world position, plane normal, material and local axes.
  // Untouched fragments keep their old ordering and attributes across a cut.
  function pack(body){
    if(body.data)return body.data;
    let count=0;
    for(const f of body.faces){
      if(!f.pieces){f.pieces=[];dice(f.loop,f.pieces);}
      for(const loop of f.pieces)count+=loop.length-2;
    }
    const data=body.data=new Float32Array(count*30);
    let k=0;
    for(const {pieces,n,kind} of body.faces){
      const put=v=>{
        data[k++]=v.x;data[k++]=v.y;data[k++]=v.z;
        data[k++]=n.x;data[k++]=n.y;data[k++]=n.z;
        data[k++]=kind;data[k++]=body.c;data[k++]=body.s;data[k++]=body.style;
      };
      for(const loop of pieces)for(let j=2;j<loop.length;j++){
        put(loop[0]);put(loop[j-1]);put(loop[j]);
      }
    }
    return data;
  }
  function cameraPlanes(camera){
    camera.updateMatrixWorld();
    const clip=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    return new T.Frustum().setFromProjectionMatrix(clip).planes;
  }
  // For every point in the building the previous signed distance differs
  // from this one by at most |delta normal| * radius + |delta constant|.
  function cutPlane(now,old,p){
    const n=now.normal;
    const drift=n.distanceTo(old.normal)*Plan.radius+abs(now.constant-old.constant);
    if(drift>2.7)return null;
    const feet=max(1.97*n.y,-.68*n.y)+.66*Math.hypot(n.x,n.z);
    return {n,d:max(now.constant+cushion+drift,feet-n.dot(p))};
  }
  function opposite(p){return {n:p.n.clone().negate(),d:-p.d};}
  // A - B. On each pass the outside piece survives and the remainder
  // proceeds to the next plane. The final intersection is discarded.
  function subtract(body,hole){
    if(!body.box.intersectsBox(hole.box))return [body];
    let rest=body;
    const pieces=[];
    for(const f of hole.faces){
      const inside=clip(rest,opposite(f));
      if(!inside)return [body];
      if(inside!==rest){
        const part=clip(rest,f);
        if(part)pieces.push(part);
        rest=inside;
      }
    }
    return pieces;
  }
  const key=(x,z)=>x*128+z;
  class Library {
    constructor(scene,seed){
      if(seed==null){
        const input=new URLSearchParams(location.search).get("seed");
        seed=input!==null&&Number.isFinite(+input)?+input:Math.floor(Math.random()*2**32);
      }
      this.seed=seed>>>0;
      this.random=Strata.random(this.seed^0x5b781d3);
      this.fixed=Plan.shell().map(solid);
      this.bodies=Plan.edition(this.seed,true).map(solid);
      this.mesh=new T.Mesh(new T.BufferGeometry(),Paper.material());
      this.mesh.frustumCulled=false;scene.add(this.mesh);
      this.ground=0;this.eye=0;this.clock=.55;this.edits=0;
      this.refresh();
    }
    refresh(){
      const bodies=this.fixed.concat(this.bodies);
      let length=0;
      this.bins=new Map();
      for(const body of bodies){
        length+=pack(body).length;
        const {min:a,max:b}=body.box;
        for(let x=floor(a.x);x<=floor(b.x);x++)for(let z=floor(a.z);z<=floor(b.z);z++){
          const k=key(x,z);
          if(!this.bins.has(k))this.bins.set(k,[]);
          this.bins.get(k).push(body);
        }
      }
      if(!this.buf||this.buf.array.length<length){
        const g=new T.BufferGeometry();
        this.mesh.geometry.dispose();this.mesh.geometry=g;
        this.buf=new T.InterleavedBuffer(new Float32Array(ceil(length/10*1.28)*10),10).setUsage(T.DynamicDrawUsage);
        for(const [name,size,start] of [["position",3,0],["normal",3,3],["finish",4,6]])
          g.setAttribute(name,new T.InterleavedBufferAttribute(this.buf,size,start));
      }
      let offset=0;
      for(const body of bodies){
        this.buf.array.set(body.data,offset);offset+=body.data.length;
      }
      this.buf.clearUpdateRanges();this.buf.addUpdateRange(0,length);
      this.buf.needsUpdate=true;
      this.mesh.geometry.setDrawRange(0,length/10);
    }
    // Sample the *old* lip of the section. Carry a standing void through
    // whatever the next edition proposes, even through a stack of books.
    passage(plane,position,seed){
      const n=plane.n;
      if(abs(n.y)>.3)return null;
      const ground=this.ground<.08?0:Plan.rise;
      if(abs(ground-this.ground)>.08)return null;
      const h=Math.hypot(n.x,n.z),c=n.z/h,s=-n.x/h;
      const reach=(distance(position,plane)+(ground+.93-position.y)*n.y)/h;
      const x=position.x+s*reach,z=position.z-c*reach;
      const width=1.17+(seed%59)*.01,length=2.75+((seed>>>8)%23)*.1;
      const safe=(along)=>{
        for(const u of [-.5,-.25,0,.25,.5]){
          for(const v of [-.6,-.08]){
            const X=x+c*(along+width*u)+s*v,Z=z+s*(along+width*u)-c*v;
            if(abs(this.floorAt(X,Z,ground)-ground)>.08||this.blocked(X,Z,ground))return false;
          }
        }
        return true;
      };
      for(let j=0;j<=14;j++){
        const u=ceil(j/2)*.36*(j%2?1:-1);
        if(!safe(u))continue;
        const v=(length-.62)*.5;
        const box={x:x+c*u+s*v,z:z+s*u-c*v,w:width,l:length+.62,c,s,style:.7};
        const voidBox=solid({...box,kind:Plan.finish.cut,y:ground+1.16,h:2.32});
        const deck=ground?solid({...box,kind:Plan.finish.wood,y:ground-.09,h:.18}):null;
        return {voidBox,deck,width,length,ground};
      }
      return null;
    }
    // Work on an unpublished copy. Old draw data and collision bins stay
    // paired until the last camera check succeeds.
    *draft(plane,seed,position){
      const keep=[],back=opposite(plane);
      const passage=this.passage(plane,position,seed);
      let work=0;
      for(const b of this.bodies){
        const part=clip(b,plane);
        if(part){pack(part);keep.push(part);}
        if(++work%24===0)yield;
      }
      const kept=keep.length;
      for(const b of Plan.edition(seed,false,position)){
        const n=back.n;
        const support=abs(n.x*b.c+n.z*b.s)*b.w+abs(n.y)*b.h+abs(n.z*b.c-n.x*b.s)*b.l;
        if(n.x*b.x+n.y*b.y+n.z*b.z+back.d+support*.5<=EPS)continue;
        const part=clip(solid(b),back);
        if(part)for(const piece of passage?subtract(part,passage.voidBox):[part]){
          pack(piece);keep.push(piece);
        }
        if(++work%12===0)yield;
      }
      if(passage?.deck){
        const deck=clip(passage.deck,back);
        if(deck){pack(deck);keep.push(deck);}
      }
      return {keep,kept,passage};
    }
    update(camera,dt,budget=5){
      const now=cameraPlanes(camera),previous=this.current||now;
      this.current=now;
      this.clock-=dt;
      if(this.clock>0)return;
      if(!this.job){
        // Rear, side planes and either pitch plane; never edit the far clip.
        const index=[5,0,1,5,3,5,1,0,2][this.edits%9];
        const plane=cutPlane(now[index],previous[index],camera.position);
        if(!plane)return;
        const interval=.62+.24*this.random(),seed=(this.random()*2**32)>>>0;
        const work=this.draft(plane,seed,camera.position.clone());
        this.job={index,plane,seed,interval,work};
      }
      const {index,plane,seed,interval,work}=this.job;
      const valid=view=>plane.d+1e-7>=view.constant+cushion+
        plane.n.distanceTo(view.normal)*Plan.radius;
      const n=plane.n;
      const foot=max((camera.position.y-this.ground+.35)*n.y,-.68*n.y)+.66*Math.hypot(n.x,n.z);
      if(!valid(now[index])||!valid(previous[index])||distance(camera.position,plane)<foot-1e-6){
        this.job=null;return;
      }
      const start=budget===Infinity?0:performance.now();
      let step;
      do{
        step=work.next();
        if(step.done)break;
      }while(budget===Infinity||performance.now()-start<budget);
      if(!step.done)return;
      const {keep,kept,passage}=step.value;
      this.last={plane,seed,kept,added:keep.length-kept,passage};
      this.bodies=keep;
      this.edits++;this.job=null;this.clock=interval;
      this.refresh();
    }

    // Intersect a vertical line with every half-space of a surviving body.
    // The upper interval endpoint is also the exact surface of a tread.
    interval(b,x,z){
      const {min:a,max:c}=b.box;
      if(x<a.x||x>c.x||z<a.z||z>c.z)return null;
      let low=a.y,high=c.y;
      for(const f of b.faces){
        const d=-f.d-f.n.x*x-f.n.z*z;
        if(f.n.y>EPS)high=min(high,d/f.n.y);
        else if(f.n.y<-EPS)low=max(low,d/f.n.y);
        else if(d<-EPS)return null;
        if(low>high+EPS)return null;
      }
      return [low,high];
    }
    floorAt(x,z,reference){
      let level=-Infinity;
      for(const b of this.bins.get(key(floor(x),floor(z)))||[]){
        const s=this.interval(b,x,z);
        if(s&&s[1]<=reference+.215)level=max(level,s[1]);
      }
      return level;
    }
    blocked(x,z,ground){
      for(const b of this.bins.get(key(floor(x),floor(z)))||[]){
        if(b.box.max.y<=ground+.216||b.box.min.y>=ground+1.87)continue;
        const s=this.interval(b,x,z);
        if(s&&s[1]>ground+.216&&s[0]<ground+1.87)return true;
      }
      return false;
    }
    tryStep(p,x,z){
      const level=this.floorAt(x,z,this.ground);
      if(!Number.isFinite(level)||level<this.ground-.31)return false;
      if(this.blocked(x,z,level))return false;
      for(let i=0;i<10;i++){
        const a=i*.2*Math.PI;
        if(this.blocked(x+.185*Math.cos(a),z+.185*Math.sin(a),level))return false;
      }
      this.ground=level;p.x=x;p.z=z;
      return true;
    }
    move(p,dx,dz){
      const steps=ceil(Math.hypot(dx,dz)/.045);
      for(let j=0;j<steps;j++){
        const u=dx/steps,v=dz/steps;
        if(this.tryStep(p,p.x+u,p.z+v))continue;
        if(abs(u)>1e-7)this.tryStep(p,p.x+u,p.z);
        if(abs(v)>1e-7)this.tryStep(p,p.x,p.z+v);
      }
    }
    cameraGround(dt){
      this.eye+=(this.ground-this.eye)*(1-Math.exp(-dt*16));
      return this.eye;
    }
  }
  Library.geometry={solid,clip,pack,cutPlane,cameraPlanes,subtract};
  return Library;
})();
