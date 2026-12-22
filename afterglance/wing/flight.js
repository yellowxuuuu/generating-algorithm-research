"use strict";
const Flight=(()=>{
  const T=THREE,{sin,cos,PI,abs}=Math;
  const tint=[0xffae3d,0x53eee0,0xff6964];
  const color=(c,k=1)=>new T.Color(c).multiplyScalar(k);
  function surface(geometry,c,k=1){
    return new T.Mesh(geometry,new T.MeshBasicMaterial({color:color(c,k),side:T.DoubleSide}));
  }
  function facet(parent,pts,c,k=1){
    const geometry=new T.BufferGeometry().setFromPoints(pts.map(p=>new T.Vector3(...p)));
    if(pts.length===4)geometry.setIndex([0,1,2,2,3,0]);
    const m=surface(geometry,c,k);parent.add(m);return m;
  }
  function envelope(c){
    const g=new T.Group();
    const A=[-.165,.105,0],B=[.165,.105,0],C=[.165,-.105,0],D=[-.165,-.105,0];
    facet(g,[A,B,C,D],0xe5ad63);
    facet(g,[A,D,[.035,.002,.01]],0xffd995);
    facet(g,[B,C,[-.035,.002,.01]],0xffefbf);
    facet(g,[D,C,[0,.037,.024]],0xffdba4);
    facet(g,[A,B,[0,-.028,.032]],0xfff8dc,1.18);
    const seal=surface(new T.CylinderGeometry(.035,.036,.016,10),0x932015);
    seal.rotation.x=PI/2;seal.position.set(0,-.017,.036);g.add(seal);
    const star=surface(new T.OctahedronGeometry(.021),c,2.3);
    star.position.set(0,-.017,.048);star.scale.z=.36;g.add(star);
    return g;
  }
  function swallow(c){
    const g=new T.Group(),wings=[];
    const beak=[0,.083,.197],crown=[0,.111,.108],back=[0,.036,-.105],belly=[0,-.07,.05];
    for(const s of [-1,1]){
      const side=[s*.066,.018,.035],cheek=[s*.052,.062,.102];
      facet(g,[side,belly,back],0xffdfab);
      facet(g,[crown,back,side],c,1.65);
      facet(g,[belly,cheek,side],0xfff8de,1.4);
      facet(g,[side,crown,cheek],c,1.35);
      facet(g,[cheek,crown,beak],0xffcf72,1.46);
      facet(g,[belly,cheek,beak],0xfff1cd);
      facet(g,[back,[s*.123,.085,-.274],side],c,1.51);
      facet(g,[[0,-.03,-.03],[s*.123,.085,-.274],back],0xffd790);
      const wing=new T.Group();
      wing.position.set(s*.032,.017,0);
      const top=[s*.308,.163,-.129],tip=[s*.113,.041,.039],root=[0,.001,-.097];
      facet(wing,[[0,0,.089],tip,root],0xfff5d5,1.44);
      facet(wing,[root,tip,top],c,2.5);
      facet(wing,[root,[s*.171,.043,-.152],top],c,1.28);
      facet(wing,[[s*.052,.025,-.048],[s*.193,.079,-.185],root],0xffebbc,1.53);
      g.add(wing);wings.push(wing);
      const eye=surface(new T.SphereGeometry(.008,8,6),0x362234);
      eye.position.set(s*.048,.073,.114);g.add(eye);
    }
    g.flap=t=>{wings[0].rotation.z=-t;wings[1].rotation.z=t;};
    return g;
  }
  function sparks(c){
    const geom=new T.BufferGeometry();
    geom.setAttribute("position",new T.BufferAttribute(new Float32Array(3*48),3));
    const m=new T.ShaderMaterial({uniforms:{ink:{value:color(c,2.5)}},
      vertexShader:`void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(28./max(.1,-p.z),2.,32.);
      }`,
      fragmentShader:`uniform vec3 ink;
        void main(){vec2 q=gl_PointCoord-.5;float r=dot(q,q);
        gl_FragColor=vec4(ink,exp(-r*30.)*.42+exp(-r*181.));}`,
      depthWrite:false,transparent:true,blending:T.AdditiveBlending});
    const pts=new T.Points(geom,m);pts.frustumCulled=false;
    pts.place=(count,fn)=>{
      const data=geom.attributes.position;
      for(let i=0;i<count;i++)data.setXYZ(i,...fn(i));
      data.needsUpdate=true;geom.setDrawRange(0,count);
    };
    return pts;
  }
  class Story{
    constructor(world,query){
      this.world=world;
      const run=world.run;
      Object.assign(this,Migration.layout(run));
      const [x,z]=run.eye,target=this.points[0];
      world.start={x,z};
      world.yaw=Math.atan2(x-target.x,z-target.z);
      world.pitch=Math.atan2(target.y-1.62,Math.hypot(x-target.x,z-target.z));
      this.index=Math.max(0,Math.min(3,Number(query?.get("return"))|0));
      this.setPhase(this.index===3?"home":"letter");
      this.time=0;this.timer=0;this.ray=new T.Raycaster();
      this.end=false;this.started=false;
    }
    ready(){
      const scene=this.world.scene;
      this.nest=Migration.point(this.sites[0],0,1.24,.49);
      this.slots=this.points.map((p,i)=>{
        const o=this.sites[i],root=new T.Group();root.position.copy(p);
        root.rotation.y=(o.a?0:PI/2)+(o.sign<0?PI:0);
        const mail=envelope(tint[i]),bird=swallow(tint[i]),dust=sparks(tint[i]);
        const halo=surface(new T.TorusGeometry(.216,.004,6,64),tint[i],2.1);
        halo.position.z=-.025;
        const stone=surface(new T.OctahedronGeometry(.049),tint[i],2);
        stone.position.copy(Migration.point(this.sites[0],(i-1)*.225,1.002,.275));
        root.add(mail,halo);scene.add(root,dust,bird,stone);
        return {root,mail,halo,bird,dust,stone};
      });
      this.floor=sparks(0xffcf71);scene.add(this.floor);
      if(typeof document==="undefined")return;
      this.canvas=document.getElementById("trail");
      if(!this.canvas)return;
      const begin=()=>{
        if(this.started)return;
        this.started=true;
        try{this.audio=new AudioContext();this.audio.resume().catch(()=>{});}catch{}
      };
      addEventListener("pointerdown",begin);
      addEventListener("keydown",e=>{
        begin();
        if(e.code==="KeyG"&&!e.ctrlKey&&!e.metaKey&&!e.repeat)this.returnHome();
      });
      document.addEventListener("pointerdown",e=>{
        if(e.pointerType==="touch"&&(this.lost||this.end)&&Math.abs(e.clientX-innerWidth/2)<52&&e.clientY<90)this.returnHome();
      });
    }
    returnHome(){
      const url=new URL(location.href);
      url.searchParams.set("seed",this.world.run.seed);
      url.searchParams.set("return",this.end?0:this.index);
      for(const flag of ["fly","pause","tune","split"])url.searchParams.delete(flag);
      location.assign(url.href);
    }
    chime(notes){
      const a=this.audio;if(!a||a.state!=="running")return;
      notes.forEach((n,i)=>{
        const o=a.createOscillator(),gain=a.createGain(),t=a.currentTime+i*.127;
        o.frequency.value=329.63*2**(n/12);
        gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.073,t+.022);
        gain.gain.exponentialRampToValueAtTime(.0001,t+.93);
        o.connect(gain);gain.connect(a.destination);o.start(t);o.stop(t+.96);
      });
    }
    setPhase(phase){
      this.phase=phase;this.timer=0;this.hold=0;this.absent=0;this.routeTime=0;
    }
    get target(){return this.index===3?this.nest:this.points[this.index];}
    get stop(){return this.index===3?0:this.index;}
    focus(camera){
      const vec=this.target.clone().sub(camera.position),distance=vec.length();
      this.distance=distance;
      const f=camera.getWorldDirection(new T.Vector3());
      this.dot=f.dot(vec.normalize());
      this.ray.set(camera.position,vec);
      this.ray.far=Math.max(0,distance-.034);
      this.clear=this.dot>0&&distance<11&&!this.ray.intersectObjects(this.world.objects,false).length;
      this.aiming=this.clear&&distance<2.85&&this.dot>Math.cos(.105+Math.atan(.093/distance));
      return this.aiming;
    }
    act(c){
      if(this.world.observer||this.end||this.lost||!this.focus(c))return false;
      if(!this.world.paused)this.advance();
      return true;
    }
    advance(){
      if(this.phase==="letter"){
        this.setPhase("turn");this.chime([0,7]);
      }else if(this.phase==="bird"){
        this.setPhase("flying");this.chime([4,7,12]);
        const a=this.target.clone(),b=this.slots[this.index].stone.position.clone();
        const pts=[a,Migration.point(this.sites[this.index],0,a.y+.27,this.sites[this.index].d+.28)];
        if(this.index===2){
          const e=this.door,[x,z]=Rooms.point(e.a,e.p,(e.door.lo+e.door.hi)/2);
          const side=Math.sign((e.a?a.z:a.x)-e.p);
          for(const k of [.48,0,-.48])pts.push(new T.Vector3(x+(e.a?0:side*k),1.89,z+(e.a?side*k:0)));
        }
        pts.push(Migration.point(this.sites[0],0,1.91,1.16),b.clone().add(new T.Vector3(0,.39,0)),b);
        this.curve=new T.CatmullRomCurve3(pts);
        this.duration=1.55+this.curve.getLength()*.15;
      }else if(this.phase==="home"){
        this.setPhase("dawn");this.chime([0,4,7,11,12,16,19,24]);
      }
    }
    tick(dt,g,prev){
      this.time+=dt;this.timer+=dt;
      if(this.phase==="turn"){
        const p=this.target;
        // Covers the swept wingtips, letter, halo and the active sparkle.
        const v=this.sites[this.index],w=this.index===1?.327:.412,d=this.index===1?.258:.412;
        const dx=v.a?w:d,dz=v.a?d:w;
        const b=[p.x-dx,p.z-dz,p.x+dx,p.z+dz,p.y-.36,p.y+.396];
        const {s,settings}=this.world.run;
        const can=[g,prev].every(q=>{
          const v={g:q,planes:DetailSight.lens(q)};
          return !DetailSight.visible(b,v)||(settings.cover&&DetailSight.test(b,DetailSight.view(q,s,true)));
        });
        this.absent=can?this.absent+dt:0;
        if(this.absent>.22){this.setPhase("bird");this.chime([12,7,16]);}
      }else if(this.phase==="flying"){
        if(this.timer>=this.duration){
          this.index++;this.setPhase(this.index===3?"home":"letter");this.chime([7,12,19]);
        }
      }else if(this.phase==="dawn"){
        if(this.timer>6.4){this.end=true;this.setPhase("rest");}
      }else if(!this.end){
        this.hold=this.started&&this.aiming?this.hold+dt:0;
        if(this.hold>=(this.phase==="home"?1.12:.84))this.advance();
      }
    }

    update(camera,dt,g,prev){
      const w=this.world;
      if(this.canvas)this.canvas.hidden=!!w.observer;
      if(this.rooms.some(r=>!w.run.s.life.has(r))){
        this.lost=true;w.run.anchors.clear();
        for(const f of this.slots)for(const m of Object.values(f))m.visible=false;
        this.floor.visible=false;this.aiming=false;
        this.hud(camera);return;
      }
      this.focus(camera);
      const live=!w.paused&&!w.observer;
      if(live)this.tick(dt,g,prev);
      const t=this.time,stage=this.phase,final=stage==="dawn",j=this.index;
      const origin=this.nest;
      for(let i=0;i<3;i++){
        const {root,bird,stone,mail,halo,dust}=this.slots[i];
        const active=i===j,p=this.points[i],sent=i<j;
        root.visible=!sent&&p.distanceTo(camera.position)<Home.FAR-.6;
        mail.visible=!active||stage==="letter"||stage==="turn";
        mail.rotation.z=active?.049*sin(t*1.83):0;
        halo.visible=active&&stage!=="flying";
        halo.scale.setScalar((stage==="turn"?1.13:1)+.056*sin(t*3));
        stone.visible=sent&&origin.distanceTo(camera.position)<Home.FAR-.65;
        stone.rotation.y=t*1.76;
        bird.visible=(active&&(stage==="bird"||stage==="flying"))||sent;
        let f=.035*sin(t*2);
        bird.scale.setScalar(1);
        if(sent){
          const u=final?Math.min(1,this.timer/6.4):0;
          const k=sin(PI*u)**.72,rot=i*2*PI/3+u*10;
          bird.position.copy(stone.position);
          bird.position.y+=.124+k*(1.26+.31*sin(rot));
          const lift=Migration.point(this.sites[0],cos(rot)*.72,bird.position.y,1.13+.53*sin(rot));
          bird.position.lerp(lift,k);
          bird.scale.setScalar(.315+k*.93);bird.rotation.y=this.slots[0].root.rotation.y+.54+k*rot;
          f=.41*k*sin(16*t);
        }else if(stage==="flying"&&active){
          const u=Math.min(1,this.timer/this.duration);
          bird.position.copy(this.curve.getPointAt(u));
          bird.lookAt(this.curve.getPointAt(Math.min(1,u+.017)));
          bird.scale.setScalar(1-.685*u**4);f=.66*sin(18*t);
        }else{
          bird.position.copy(p);bird.position.y+=.022*sin(t*3);
          bird.rotation.set(0,root.rotation.y+.48+.14*sin(t*1.26),0);
          if(i===1)bird.scale.setScalar(.56);
          f=.13*sin(5*t);
        }
        bird.visible=bird.visible&&bird.position.distanceTo(camera.position)<Home.FAR-.5;
        dust.visible=(active||final||stage==="home")&&(bird.visible||root.visible);
        if(!bird.visible&&!root.visible)dust.visible=false;
        bird.flap(f);
        if(dust.visible){
          dust.position.copy(bird.visible?bird.position:p);
          const r=final?.66:stage==="turn"?.306:.228;
          dust.place(final?48:19,k=>{
            const a=t*(.89+.17*(k%3))+k*2.4;
            const depth=i===1&&stage==="turn"?.15:r;
            return this.sites[i].a?[r*cos(a),r*sin(a*1.3),depth*sin(a)]:[depth*cos(a),r*sin(a*1.3),r*sin(a)];
          });
        }
      }
      this.floor.visible=false;
      if(w.observer)return;
      if(!this.end&&!final&&stage!=="turn"&&stage!=="flying"&&(!this.clear||this.distance>2.85)){
        this.routeTime-=dt;
        if(this.routeTime<=0){
          this.routeTime=.24;
          const points=Migration.route(w.run,camera.position,this.rooms[this.stop],this.sites[this.stop]);
          this.path=points.length>1?new T.CatmullRomCurve3(points):null;
        }
        if(this.path&&this.path.getLength()>.46){
          this.floor.visible=true;
          this.floor.place(29,i=>{
            const q=this.path.getPointAt(((i+t*6)%29)/29);
            return [q.x,.098+.066*sin(i*2.4+t),q.z];
          });
        }
      }
      this.hud(camera);
    }
    hud(camera){
      const canvas=this.canvas;if(!canvas||canvas.hidden)return;
      const W=innerWidth,H=innerHeight,D=Math.min(2,devicePixelRatio),m=Math.min(W,H);
      if(canvas.width!==Math.round(W*D)||canvas.height!==Math.round(H*D)){
        canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);
      }
      const c=canvas.getContext("2d"),t=this.time;
      c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);
      const arc=(x,y,r,f=1)=>{
        c.beginPath();c.arc(x,y,r,-PI/2,2*PI*f-PI/2);c.stroke();
      };
      const paint=["#ffca64","#73ffef","#ff9080","#ffe5a2"][this.index];
      c.lineCap="round";c.lineWidth=1.75;
      c.shadowColor="#39220f";c.shadowBlur=5;
      // The three empty sockets on the desk echo these small diamonds.
      for(let i=0;i<3;i++){
        c.save();c.translate(W/2+(i-1)*22,32);c.rotate(PI*.25);
        c.strokeStyle="#fff2c8d9";c.strokeRect(-4,-4,8,8);
        if(i<this.index){c.fillStyle=["#ffd567","#65ffe2","#ff9676"][i];c.fillRect(-3,-3,6,6);}
        c.restore();
      }
      if(this.end||this.lost){
        c.strokeStyle="#fff1bc";arc(W/2,64,9,.87);
        c.beginPath();c.moveTo(W/2-12,57);c.lineTo(W/2-6,57);c.lineTo(W/2-7,63);c.stroke();
        return;
      }
      if(this.phase==="dawn"){
        const k=Math.sin(PI*Math.min(1,this.timer/6.4));
        const glow=c.createRadialGradient(W/2,H/2,0,W/2,H/2,m*.94);
        glow.addColorStop(0,"#ffe19900");glow.addColorStop(1,"#ffd678");
        c.globalAlpha=k*.56;c.fillStyle=glow;c.fillRect(0,0,W,H);c.globalAlpha=1;return;
      }
      if(this.phase==="flying")return;
      c.strokeStyle=paint;c.shadowColor=paint;c.shadowBlur=7;
      if(this.phase!=="turn"&&this.aiming){
        c.lineWidth=2.1;arc(W/2,H/2,12,.035+this.hold/(this.phase==="home"?1.12:.84));
        c.strokeStyle="#fff7decc";c.lineWidth=1;arc(W/2,H/2,13);
        return;
      }
      const guide=this.floor.visible&&(!this.clear||this.distance>3.6);
      const dest=guide?this.path.getPointAt(Math.min(.9,1.75/this.path.getLength())):this.target;
      if(guide)dest.y=1.32;
      const q=dest.clone().applyMatrix4(camera.matrixWorldInverse);
      const turn=this.phase==="turn";
      const angle=turn?(camera.rotation.x<-.91?-.79:0):Math.atan2(-q.y, q.x||.001);
      const behind=q.z>=0;
      const screen=q.clone().applyMatrix4(camera.projectionMatrix);
      const edge=turn||behind||Math.max(abs(screen.x),abs(screen.y))>.9;
      const dir=behind&&!turn?(q.x<0?PI:0):angle;
      const X=edge?W*.39*cos(dir):W*.5*screen.x,Y=edge?H*.34*sin(dir):-H*.5*screen.y;
      const r=turn?(t*.67)%1:1;
      c.save();c.translate(W*.5+X*r,H*.5+Y*r);
      c.rotate(Math.atan2(Y,X));
      c.globalAlpha=turn?.23+.76*sin(r*PI):.74+.21*sin(t*4);
      c.fillStyle=paint;
      // Pulses stream toward the screen edge to invite a turn. No words.
      for(let i=0;i<(turn?4:2);i++){
        c.beginPath();c.moveTo(-6,-7);c.lineTo(3,0);c.lineTo(-6,7);c.stroke();
        c.translate(-10,0);c.globalAlpha*=.58;
      }
      c.restore();
    }
  }
  return Story;
})();
