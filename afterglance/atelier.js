// Static pieces share batches and a room-local lighting field. A hidden swap
// cannot alter the lights, shadows or reflections on a visible surface.
const Atelier = (() => {
  const T=THREE, pi=Math.PI, tau=pi*2;
  const vertexShader=`
    attribute vec4 pigment;
    varying vec4 ink;
    varying vec3 P, N;
    varying vec2 st;
    void main(){
      ink=pigment;
      st=uv;
      P=(modelMatrix*vec4(position,1.)).xyz;
      N=mat3(modelMatrix)*normal;
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`;
  const fragmentShader=`
    uniform sampler2D surface;
    uniform vec3 daylight;
    uniform vec2 repeatUV;
    varying vec4 ink;
    varying vec3 P, N;
    varying vec2 st;
    float sat(float v){return clamp(v,0.,1.);}
    float sq(float a){return a*a;}
    void main(){
      vec3 base=ink.rgb;
      float alpha=1.;
      #ifdef PAINT
        vec4 texel=texture2D(surface,st*repeatUV);
        base*=texel.rgb;
        alpha=texel.a;
      #endif
      vec3 V=normalize(cameraPosition-P);
      vec3 n=normalize(N);
      if(dot(n,V)<0.) n=-n;
      vec3 p=vec3(mod(P.x+5.,10.)-5.,P.y,mod(P.z+5.,10.)-5.);
      vec2 q=abs(p.xz);
      vec2 w=vec2(min(q.x,q.y),max(q.x,q.y));
      float corner=sat(5.-w.x);
      float edge=sat(1.65*(5.-w.y));
      float foot=sat(P.y*1.6);
      float top=sat((5.6-P.y)*2.);
      float ao=(.65+.35*corner)*(.63+.37*max(edge,1.-abs(n.y)))*(.54+.46*max(foot,abs(n.y)))*(.61+.39*max(top,abs(n.y)));
      float r=length(p.xz);
      vec3 cool=vec3(.42,.76,1.);
      vec3 warm=vec3(1.,.62,.27);
      vec3 lamp=vec3(2.92,2.17,4.51);
      vec3 L=vec3(lamp.x-w.x, lamp.y-P.y, lamp.z-w.y);
      float s=dot(L,L);
      float fill=1./(1.+.16*r*r+.22*sq(3.6-P.y));
      vec3 up=normalize(vec3(-p.x,4.35-P.y,-p.z)+vec3(.001));
      vec3 light=vec3(.36,.46,.58)*(.91+.24*n.y);
      light+=warm*(.32+max(0.,dot(up,n)))*fill*1.36;
      light+=vec3(1.,.59,.26)*1.65/(1.26+s*1.48);
      light+=cool*.4/(1.+sq(4.9-w.y)+.24*w.x*w.x);
      light+=warm*.42*exp(-4.*abs(P.y-5.02))*sat(w.y-3.6);
      light+=vec3(.14,.16,.21)*sat(dot(n,normalize(vec3(.35,.6,-.5))));
      float sheen=pow(1.-sat(dot(n,V)),3.);
      vec3 R=reflect(-V,n);
      float glitter=pow(max(0.,dot(R,up)),18.);
      float metal=step(.5,ink.w);
      vec3 col=base*light*ao;
      if(metal>.5){
        float env=.44+.45*pow(abs(R.y),3.)+.32*pow(abs(R.x),5.)+.54*pow(abs(R.z),8.);
        col=base*(light*.51+env*.63)*ao+vec3(1.,.76,.40)*(.32*sheen+.5*glitter+.11/(s+.48));
      }
      if(P.y<.035){
        // Blurred images of the permanent sconces and pendant in the stone.
        vec3 F=vec3(w.x,0.,w.y);
        vec2 f=F.xz-vec2(2.92,4.51);
        vec3 v=vec3(V.x*sign(p.x),V.y,V.z*sign(p.z));
        if(q.x>q.y) v.xz=v.zx;
        vec2 a=f-v.xz*2.17/max(.02,v.y);
        vec2 b=p.xz-V.xz*4.1/max(.02,V.y);
        float pools=1./(1.+1.7*dot(f,f));
        float reflection=.6/(1.+dot(a,a)*.73)+.55/(1.+sq(length(b)-1.14));
        float rug=step(.006,P.y);
        col+=warm*(.27*pools+reflection*(1.-rug))+.058*cool*sheen;
        col+=.09*warm/(1.+r*r);
      }
      // Roll off bright brass without clipping the gold to white.
      float peak=max(max(col.r,col.g),col.b);
      if(peak>.83) col*=(.83+.17*(1.-exp(-5.88*(peak-.83))))/peak;
      if(ink.w>1.5) col=base;
      col*=daylight;
      float mist=smoothstep(3.,24.,distance(P,cameraPosition));
      col=mix(col,vec3(.115,.20,.29),mist*.33);
      col=mix(col,vec3(.067,.113,.175),smoothstep(15.,24.,distance(P,cameraPosition)));
      col+=.009*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))-.5);
      gl_FragColor=vec4(col,alpha);
    }`;
  const materials=new Map();
  function material(map) {
    if(!materials.has(map)) {
      const mat=new T.ShaderMaterial({
        uniforms:{daylight:{value:new T.Vector3(1,1,1)},surface:{value:map},repeatUV:{value:map?.repeat || new T.Vector2(1,1)}},
        defines:map?{PAINT:1}:{},vertexShader,fragmentShader,side:T.DoubleSide,
        transparent:map===Art.shadow,depthWrite:map!==Art.shadow
      });
      materials.set(map,mat);
    }
    return materials.get(map);
  }
  const shapes=new Map();
  function cached(key,build) {
    if(!shapes.has(key))shapes.set(key,build());
    return shapes.get(key);
  }
  const cube=new T.BoxGeometry(), plane=new T.PlaneGeometry();
  const unitY=new T.Vector3(0,1,0), point=new T.Vector3(), normal=new T.Vector3();
  const mat=new T.Matrix4(), normalMat=new T.Matrix3();
  const quat=new T.Quaternion(), euler=new T.Euler(), pos=new T.Vector3(), size=new T.Vector3();
  const rgb=new Map();
  function tint(hex) {
    if(!rgb.has(hex)) rgb.set(hex,new T.Color(hex).convertLinearToSRGB());
    return rgb.get(hex);
  }
  function group(parent,x=0,y=0,z=0,angle=0) {
    const g=new T.Group();
    parent.add(g); g.position.set(x,y,z); g.rotation.y=angle; return g;
  }
  const halos=new Map();
  function glow(parent,x,y,z,diameter,color=0xffad43,strength=.53) {
    const key=color+','+strength;
    if(!halos.has(key))halos.set(key,new T.SpriteMaterial({map:Art.halo,color,opacity:strength,
      transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    const s=new T.Sprite(halos.get(key));
    s.scale.setScalar(diameter); s.position.set(x,y,z);
    parent.add(s);return s;
  }
  // Batch once in local coordinates so all four wings can instance the same pieces.
  class Batch {
    constructor(){ this.parts=new Map(); }
    data(map) {
      if(!this.parts.has(map))this.parts.set(map,{p:[],n:[],uv:[],ink:[],index:[]});
      return this.parts.get(map);
    }
    shape(geo,x,y,z,sx,sy,sz,col,kind,rotation,map) {
      const part=this.data(map),off=part.p.length/3, a=geo.attributes, ink=tint(col);
      if(rotation?.isQuaternion) quat.copy(rotation);
      else quat.setFromEuler(euler.set(...(rotation||[0,0,0]),'YXZ'));
      mat.compose(pos.set(x,y,z),quat,size.set(sx,sy,sz));
      normalMat.getNormalMatrix(mat);
      for(let i=0;i<a.position.count;i++){
        point.fromBufferAttribute(a.position,i).applyMatrix4(mat);
        normal.fromBufferAttribute(a.normal,i).applyNormalMatrix(normalMat);
        part.p.push(point.x,point.y,point.z);
        part.n.push(normal.x,normal.y,normal.z);
        part.ink.push(ink.r,ink.g,ink.b,kind);
        part.uv.push(a.uv.getX(i),a.uv.getY(i));
      }
      for(const i of geo.index.array)part.index.push(i+off);
    }
    box(x,y,z,w,h,d,c,k=0,rotation) {
      this.shape(cube,x,y,z,w,h,d,c,k,rotation);
    }
    card(x,y,z,w,h,map,k=2,rotation) {
      this.shape(plane,x,y,z,w,h,1,0xffffff,k,rotation,map);
    }
    shade(x,z,w,d,y=.023) {
      this.card(x,y,z,w,d,Art.shadow,2,[-pi/2,0,0]);
    }
    cylinder(x,y,z,top,bottom,h,c,k=0,segments=32,rot) {
      const ratio=top/bottom;
      const geo=cached('c'+ratio+','+segments,()=>new T.CylinderGeometry(ratio,1,1,segments));
      this.shape(geo,x,y,z,bottom,h,bottom,c,k,rot);
    }
    ball(x,y,z,r,c,k=0,ry=r,rz=r) {
      const geo=r<.1?cached('bead',()=>new T.SphereGeometry(1,8,6)):
        cached('ball',()=>new T.SphereGeometry(1,20,14));
      this.shape(geo,x,y,z,r,ry,rz,c,k);
    }
    ring(x,y,z,r,t,c,k=1,flat=false,arc=tau) {
      const geo=cached('r'+t/r+','+arc,()=>new T.TorusGeometry(1,t/r,8,Math.max(24,Math.ceil(arc*10)),arc));
      this.shape(geo,x,y,z,r,r,r,c,k,flat?[-pi/2,0,0]:null);
    }
    rod(a,b,r,c,k=1,n=8) {
      const v=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
      const len=v.length(),q=new T.Quaternion().setFromUnitVectors(unitY,v.normalize());
      this.cylinder(...a.map((val,i)=>(val+b[i])*.5),r,r,len,c,k,n,q);
    }
    tri(a,b,c,col,k=0) {
      const part=this.data(), start=part.p.length/3, ink=tint(col);
      const p=new T.Vector3().fromArray(a);
      const n=new T.Vector3().fromArray(b).sub(p).cross(new T.Vector3().fromArray(c).sub(p)).normalize();
      for(const v of [a,b,c]){
        part.p.push(...v);part.n.push(n.x,n.y,n.z);part.ink.push(ink.r,ink.g,ink.b,k);part.uv.push(0,0);
      }
      part.index.push(start,start+1,start+2);
    }
    finish(parent=new T.Group()) {
      for(const [map,data] of this.parts){
        const geo=new T.BufferGeometry();
        for(const [key,attr,n] of [['p','position',3],['n','normal',3],['uv','uv',2],['ink','pigment',4]])
          geo.setAttribute(attr,new T.Float32BufferAttribute(data[key],n));
        geo.setIndex(data.index);
        const mesh=new T.Mesh(geo,material(map));
        parent.add(mesh);
      }
      this.parts.clear();
      return parent;
    }
  }
  return {Batch,group,glow,pi,tau};
})();

