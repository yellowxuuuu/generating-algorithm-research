"use strict";
// Local X follows a wall and local +Z points into the room. The same
// footprint feeds the solver's clearance test and the walking controller.
const Joinery=(()=>{
  const T=THREE,H=Rooms.height;
  const oak=0x995d35,walnut=0x583222,dark=0x362624,brass=0xd89c47,
    paper=0xeee0bf,green=0x42716a,ivory=0xe2d6b9;
  const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,16,10),
    drum=new T.CylinderGeometry(.5,.5,1,20),leaf=new T.SphereGeometry(.5,7,4);
  const palette=new Map(),identity=new T.Matrix4();
  function colour(key){
    if(typeof key!=="number")return key;
    if(!palette.has(key))palette.set(key,new T.Color(key).toArray());
    return palette.get(key);
  }
  class Batch{
    constructor(){
      this.vertices=[];this.indices=[];this.solid=[];
      this.frame=identity;this.region=[0,0,0,0];
      this.m=new T.Matrix4();this.n=new T.Matrix3();
      this.v=new T.Vector3();this.q=new T.Quaternion();this.euler=new T.Euler();
    }
    face(a,p,t,sign){
      const [x,z]=Rooms.point(a,p,t);
      this.frame=new T.Matrix4().makeRotationY((a?0:Math.PI/2)+(sign<0?Math.PI:0));
      this.frame.setPosition(x,0,z);
    }
    add(g,x,y,z,w,h,d,col,id=0,tilt=0,turn=0){
      const {position,normal}=g.attributes,V=this.vertices,i0=V.length/14;
      const m=this.m.makeRotationFromQuaternion(this.q.setFromEuler(this.euler.set(0,turn,tilt,"YXZ")));
      m.scale(this.v.set(w,h,d)).setPosition(x,y,z).premultiply(this.frame);
      const n=this.n.getNormalMatrix(m),v=this.v,c=colour(col),r=this.region;
      for(let i=0;i<position.count;i++){
        v.fromBufferAttribute(position,i).applyMatrix4(m);
        V.push(v.x,v.y,v.z);
        v.fromBufferAttribute(normal,i).applyMatrix3(n).normalize();
        V.push(v.x,v.y,v.z,c[0],c[1],c[2],id,r[0],r[1],r[2],r[3]);
      }
      for(const i of g.index.array)this.indices.push(i0+i);
    }
    box(...args){this.add(cube,...args);}
    block(x,z,w,d){
      const a=this.v.set(x-w/2,0,z-d/2).applyMatrix4(this.frame),u=a.x,v=a.z;
      const b=this.v.set(x+w/2,0,z+d/2).applyMatrix4(this.frame);
      this.solid.push([Math.min(u,b.x),Math.min(v,b.z),Math.max(u,b.x),Math.max(v,b.z)]);
    }
    mesh(material){
      const b=new T.InterleavedBuffer(new Float32Array(this.vertices),14),g=new T.BufferGeometry();
      for(const [k,n,offset] of [["position",3,0],["normal",3,3],["finish",4,6],["region",4,10]])
        g.setAttribute(k,new T.InterleavedBufferAttribute(b,n,offset));
      g.setIndex(this.indices);
      const m=new T.Mesh(g,material);m.userData.solid=this.solid;
      return m;
    }
  }
  function lamp(b,x,z,y,r){
    b.add(drum,x,(H+y)/2,z,.014,H-y,.014,dark);
    b.add(drum,x,H-.034,z,.155,.068,.155,walnut);
    b.add(drum,x,y+r*.33,z,r*.32,r*.22,r*.32,brass,9);
    b.add(ball,x,y,z,r,.77*r,r,[2.26,1.38,.62],5);
    b.add(drum,x,y-r*.38,z,r*.29,.038,r*.29,brass,9);
  }
  function room(b,r,rng){
    const w=r[2]-r[0],d=r[3]-r[1],x=r[0]+w/2,z=r[1]+d/2;
    b.region=r;
    b.box(x,-.06,z,w,.12,d,0xb88356,3);
    b.box(x,H+.06,z,w,.12,d,rng()>.32?0xd6c1a1:0x93654b,8);
    if(w*d>17&&rng()<.43){
      const rw=Math.min(w-1.65,4.6),rd=Math.min(d-1.65,3.65);
      b.region=[x,z,rw,rd];
      b.box(x,.006,z,rw,.012,rd,rng()>.5?0x974333:0x336661,4);
    }
    b.region=[0,0,0,0];
    const a=w>d?0:1,len=Math.max(w,d),many=Math.max(1,Math.floor(len/2.63));
    const offset=(rng()-.5)*.63;
    const pendant=rng()<.72;
    for(let i=0;i<many;i++){
      const p=len*((i+.5)/many-.5);
      const lx=x+(a?offset:p),lz=z+(a?p:offset);
      if(pendant)lamp(b,lx,lz,2.62+rng()*.16,.45+.29*rng());
      else{
        b.add(drum,lx,H-.04,lz,.32,.08,.32,walnut);
        b.add(drum,lx,H-.087,lz,.26,.018,.26,[2.37,1.67,.94],5);
      }
    }
  }
  function shell(b,r){
    for(const a of [0,1])for(const sign of [1,-1]){
      const p=r[a+(sign<0?2:0)],len=r[3-a]-r[1-a];
      b.face(a,p,0,sign);
      b.block(0,0,len,.34);
      b.box(0,1.63,-.05,len,.01+H,.08,paper,6);
      b.box(0,.263,.043,len,.526,.12,walnut,2);
      b.box(0,.513,.08,len,.09,.18,oak,2);
      b.box(0,3.128,.068,len,.264,.15,walnut,2);
      b.box(0,2.62,.06,len,.085,.105,walnut,2);
      for(let i=-Math.floor(len/2.44);i<=Math.floor(len/2.44);i++){
        const px=i*1.22,deep=i%3===0;
        b.box(px,1.72,.064,deep?.114:.054,2.96,deep?.178:.084,walnut,1);
        if(px+.61<len/2)b.box(px+.61,2.805,.059,.024,.378,.072,oak,1);
      }
    }
  }
  function vase(b,x,y,z,rng,plant){
    const c=rng()>.5?0x284e4a:0xf4d9ab;
    b.add(ball,x,y+.133,z,.232,.285,.232,c,9);
    b.add(drum,x,y+.265,z,.11,.113,.11,c,9);
    b.add(drum,x,y+.313,z,.128,.026,.128,brass,9);
    if(plant)for(let i=0;i<13;i++){
      const rot=rng()*6.283,ang=.18+rng()*.82,len=.25+.23*rng();
      const dx=-Math.sin(ang)*len*.43;
      b.add(leaf,x+dx*Math.cos(rot),y+.29+Math.cos(ang)*len*.43,z-dx*Math.sin(rot),
        .18,len,.038,rng()>.5?0x426938:0x87953d,0,ang,rot);
    }
  }
  function decorate(b,len,rng,t){
    // Reserve the ends for an approach perpendicular to an adjacent door.
    const w=Math.min(3.6,len-1.95),mode=rng();
    const seat=mode<.34&&w>1.1,store=mode>.61&&w>.83;
    if(seat||store){
      const d=seat?.69:.55;
      b.block(0,d*.5,w,d);
      for(const x of [w/2-.095,-w/2+.095])for(const z of [.195,d-.084])
        b.box(x,.137,z,.06,.274,.06,walnut,1);
      if(seat){
        const textile=[0x27625d,0xcc783e,0x9b4731,0x435858][Math.floor(rng()*4)];
        b.box(0,.29,.396,w,.138,.564,walnut,2);
        const count=Math.ceil(w/.87),k=w/count;
        for(let i=0;i<count;i++){
          const x=(i+.5)*k-w/2;
          b.box(x,.422,.435,k-.012,.155,.495,textile,10);
          b.box(x,.683,.209,k-.012,.464,.156,textile,10);
          b.box(x,.462,.684,k-.012,.012,.012,oak);
        }
        for(const x of [-w/2,w/2])b.box(x,.506,.384,.048,.58,.552,oak,2);
      }else{
        b.box(0,.514,.321,w,.58,.41,walnut,2);
        b.box(0,.804,.321,w+.046,.048,.45,oak,2);
        const n=Math.ceil(w/.58);
        for(let i=0;i<n;i++){
          const x=(i+.5)*w/n-w/2;
          b.box(x,.51,.53,w/n-.012,.488,.018,oak,1);
          b.box(x,.654,.55,.096,.018,.026,brass,9);
        }
        vase(b,-w*.27,.832,.377,rng,true);
        if(w>1.6)vase(b,w*.28,.832,.34,rng,false);
      }
    }
    if(len>2.15&&rng()<(store?.18:.37)){
      const x=Math.min(len*.53,1.97),h=.85+.27*rng();
      b.box(0,1.788,.111,x+.112,h+.112,.078,walnut,2);
      b.box(0,1.788,.155,x+.045,h+.045,.014,brass,9);
      b.region=[t,1.788,x,h];
      b.box(0,1.788,.165,x,h,.018,paper,7);
    }else if(len>1.74&&rng()<.57){
      b.box(0,1.84,.117,.216,.63,.097,walnut,1);
      b.add(drum,0,1.84,.224,.14,.54,.14,[2.54,1.39,.53],5);
      for(const s of [-1,1])b.add(drum,0,1.84+s*.276,.224,.166,.062,.166,brass,9);
    }
  }
  function wall(b,e,rng){
    const {a,p,lo,hi,door}=e;
    const paint=[ivory,0xede1ca,0xd1d1b9,0x92ada1,0xd99e76][Math.floor(rng()*5)];
    const dado=rng()>.46?green:walnut;
    const head=2.37;
    for(const [l,h] of (door?[[lo,door.lo],[door.hi,hi]]:[[lo,hi]])){
      const len=h-l,t=(h+l)*.5;
      b.face(a,p,t,1);
      b.block(0,0,len,.274);
      b.region=[t,1.92,0,len>1.82?-1:0];
      b.box(0,H*.5,0,len,H,.16,paint);
      b.box(0,.393,0,len,.786,.19,dado,1);
      b.box(0,.079,0,len,.158,.224,dark,2);
      b.box(0,.791,0,len,.058,.225,oak,2);
      b.box(0,.828,0,len,.016,.216,brass,9);
      b.box(0,H-.097,0,len,.194,.236,walnut,2);
      b.box(0,H-.198,0,len,.021,.225,[1.37,.766,.294],5);
      if(len>1.74)for(const s of [-1,1]){
        b.face(a,p,t,s);b.region=[t,1.92,0,-1];
        if(rng()<.81)decorate(b,len,rng,t);
      }
    }
    if(door){
      const w=door.hi-door.lo,t=(door.hi+door.lo)/2;
      b.face(a,p,t,1);b.region=[0,0,0,0];
      for(const s of [-1,1]){
        const x=s*(w/2+.036);
        b.box(x,H/2,0,.125,H,.26,walnut,1);
        b.box(x,1.21,0,.037,2.42,.273,oak,1);
        b.box(x,.094,0,.154,.188,.297,brass,9);
        b.block(x,0,.16,.3);
      }
      b.box(0,head+.07,0,w+.22,.143,.29,walnut,2);
      b.box(0,head+.017,0,w+.14,.029,.3,brass,9);
      b.box(0,3.141,0,w,.238,.216,walnut,2);
      b.box(0,2.77,0,w,.524,.042,[.941,.615,.29],5);
      b.box(0,2.804,0,w,.038,.093,oak,2);
      const bars=Math.ceil(w/.155);
      for(let i=1;i<bars;i++)b.box(w*(i/bars-.5),2.775,0,.03,.546,.118,walnut,1);
    }
  }
  function build(key,part,mat,seed){
    // Keep both paint and wood tones as an aperture moves on the same run.
    if(part.e)key=key.split("/").slice(0,5).join("/");
    let v=seed;
    for(let i=0;i<key.length;i++)v=Math.imul(v^key.charCodeAt(i),16777619);
    const rng=Rooms.random(v),b=new Batch();
    if(part.outer)shell(b,part.outer);
    else if(part.r)room(b,part.r,rng);
    else wall(b,part.e,rng);
    return b.mesh(mat);
  }
  return {build,Batch,ball,drum,leaf};
})();
