// A small kit of local coordinates. All geometry is shared: an edge recipe
// only stores positions, scales, aperture intervals and the hour of its light.
const Architecture=(()=>{
  const {Batch,group,glow,pi,tau}=Atelier;
  const cache=new Map(),palettes=new Map();
  const sky=[[.57,.79,1.19],[1.14,.83,.71],[1.03,1,.95],[.92,.66,1.05]];
  const lamps=[0x93dfff,0xffbb73,0xffedb1,0xffa1de];
  const walls=[0x1d3b56,0x652b38,0x1a5049,0x412541],ink=0x11202a,gold=0xe4b464;
  function light(root,hour){
    root.traverse(o=>{
      if(!o.isMesh)return;
      const src=o.material,base=src.userData.base||src.id,key=base+':'+hour;
      if(!palettes.has(key)){
        const m=src.clone();
        // Share the canvas textures between all illuminants.
        m.uniforms.surface.value=src.uniforms.surface.value;
        m.uniforms.daylight.value.fromArray(sky[hour]);
        m.userData.base=base;
        palettes.set(key,m);
      }
      o.material=palettes.get(key);
    });
  }
  function model(id,build){
    if(!cache.has(id)){
      const b=new Batch(),g=new THREE.Group();
      build(b,g);cache.set(id,b.finish(g));
    }
    return cache.get(id).clone();
  }
  function put(root,child,x,y,z,a=0,sx=1,sy=1,sz=1){
    child.position.set(x,y,z);child.rotation.y=a;child.scale.set(sx,sy,sz);
    root.add(child);return child;
  }
  function deck(){
    return model('deck',b=>{
      b.card(0,0,0,10,10,Art.stone,0,[-pi/2,0,0]);
      b.box(0,5.65,0,10,.1,10,0x172c3b);
      for(let j=0;j<4;j++){
        const a=pi*j/2;
        for(const [d,w,h,c] of [[4.92,.15,.25,ink],[4.8,.051,.2,gold],[4.55,.022,.052,gold],[4.08,.12,.11,ink]]){
          b.box(d*Math.sin(a),5.59-h/2,d*Math.cos(a),9.99,h,w,c,c===ink?0:1,[0,a,0]);
        }
        b.box(4.91*Math.sign(Math.sin(a+.5)),2.78,4.91*Math.sign(Math.cos(a+.5)),.18,5.56,.18,ink);
      }
      for(const r of [1.35,2.66,2.81,3.37])b.ring(0,5.56,0,r,.023,gold,1,true);
      for(let k=0;k<24;k++){
        const a=k*tau/24;
        b.box(2.17*Math.sin(a),5.563,2.17*Math.cos(a),.021,.045,k%2?1.16:2.32,gold,1,[0,a,0]);
      }
    });
  }
  function floor(h){
    return model('rug'+h,b=>{
      b.card(0,.013,0,4.6,4.6,Art.rug,0,[-pi/2,0,0]);
      b.ring(0,.022,0,1.71,.012,lamps[h],2,true);
    });
  }
  function pillar(h){
    return model('pier'+h,b=>{
      b.shade(0,0,1.52,1.52);
      for(const [r,y,d,col,k] of [[.39,.16,.32,ink,0],[.35,.35,.066,gold,1],[.313,.5,.268,walls[h],0],[.285,.659,.04,gold,1],
        [.24,2.93,4.52,ink,0],[.31,5.15,.12,gold,1],[.414,5.32,.23,walls[h],0],[.507,5.49,.178,ink,0]])
        b.cylinder(0,y,0,r,r,d,col,k,12);
      for(let j=0;j<12;j++){
        const a=j*pi/6;
        b.cylinder(.24*Math.sin(a),2.9,.24*Math.cos(a),.017,.017,4.41,gold,1,6);
      }
      for(const y of [1,1.1,3.86,4.55,4.67])b.ring(0,y,0,.27,.027,gold,1,true);
      b.cylinder(0,4.2,0,.25,.25,.66,lamps[h],2,12);
    });
  }
  function span(h){
    // Unit interval of wall. The strips are fitted to positions sampled at
    // runtime. Each side can carry a different painting, clock or bookcase.
    return model('wall'+h,b=>{
      b.box(0,2.8,0,1,5.6,.18,walls[h]);
      b.box(0,.631,0,1,1.26,.26,ink);
      for(const [y,t,d,c] of [[.15,.29,.36,ink],[.32,.034,.36,gold],[1.13,.038,.293,gold],
        [1.25,.088,.35,ink],[1.32,.025,.335,gold],[4.71,.023,.25,gold],[5.02,.12,.38,ink],
        [5.13,.021,.391,lamps[h]],[5.32,.32,.46,ink],[5.5,.051,.5,gold]])
        b.box(0,y,0,1,t,d,c,c===ink?0:1);
      for(const s of [-1,1])for(const x of [-.461,.461])
        b.box(x,2.984,s*.113,.008,3.195,.034,gold,1);
    });
  }
  function pendant(h){
    return model('pendant'+h,(b,g)=>{
      b.cylinder(0,-.51,0,.016,.016,1.04,gold,1,8);
      b.ring(0,-1.16,0,.51,.025,gold,1,true);
      b.ring(0,-1.22,0,.51,.013,lamps[h],2,true);
      b.ball(0,-1.22,0,.263,lamps[h],2,.31);
      for(let j=0;j<6;j++){
        const a=tau*j/6,x=.51*Math.sin(a),z=.51*Math.cos(a);
        b.rod([0,-.39,0],[x,-1.16,z],.011,gold,1,6);
        b.rod([x,-1.16,z],[0,-1.63,0],.013,gold,1,6);
      }
      b.ball(0,-1.681,0,.056,gold,1,.143);
      glow(g,0,-1.2,0,2.02,lamps[h],.45);
    });
  }
  function pilgrim(){
    return model('pilgrim',(b,g)=>{
      b.shade(0,0,1.7,1.72);
      // A traveller in a pleated indigo mantle with a clock for a face.
      for(let k=0;k<24;k++){
        const at=(j,r,h)=>[Math.sin(j*tau/24)*r,h,Math.cos(j*tau/24)*r];
        const a=at(k,k%2?.43:.35,.09),c=at(k+1,k%2?.35:.43,.09);
        const u=at(k,.25,1.45),v=at(k+1,.25,1.45);
        const color=k%2?0x272542:0x413253;
        b.tri(a,c,u,color);b.tri(u,c,v,color);
        b.rod(a,c,.013,gold);
        if(k%4===0)b.rod(a,u,.009,gold);
      }
      b.ball(0,1.5,0,.315,ink,0,.18,.253);
      b.ball(0,1.775,0,.232,ink,0,.31,.228);
      b.ring(0,1.78,.199,.198,.026,gold);
      b.ball(0,1.78,.196,.177,0xffe7ae,2,.178,.041);
      b.rod([0,1.78,.24],[-.08,1.83,.24],.012,ink,0);
      b.rod([0,1.78,.24],[.068,1.91,.24],.011,ink,0);
      b.cylinder(0,2.022,0,.153,.446,.13,ink,0);
      b.ring(0,1.958,0,.45,.013,gold,1,true);
      for(const s of [-1,1]){
        b.rod([s*.22,1.5,0],[s*.386,1.1,.164],.095,ink,0);
        b.ball(s*.385,1.095,.164,.07,gold,1);
      }
      b.rod([.385,1.09,.16],[.385,.91,.16],.015,gold);
      b.cylinder(.385,.778,.16,.095,.115,.272,0xffbf63,2,8);
      for(const y of [.629,.924])b.cylinder(.385,y,.16,.125,.125,.037,gold,1,8);
      glow(g,.38,.78,.238,1.37,0xff9328,.6);
    });
  }
  function fish(h){
    return model('koi'+h,b=>{
      const c=lamps[h];
      for(const s of [-1,1]){
        const a=[0,0,.48],p=[s*.126,0,0],l=[0,.16,0],u=[0,-.134,0],z=[0,0,-.48];
        b.tri(a,l,p,c,2);b.tri(a,p,u,gold,1);
        b.tri(p,l,z,gold,1);b.tri(p,z,u,c,2);
        b.tri(p,[s*.31,.032,-.254],z,0xffdd96,2);
        b.tri(z,[s*.092,.21*s,-.74],[0,0,-.633],c,2);
        b.ball(.069*s,.025,.203,.021,ink);
      }
    });
  }
  function clock(h,minute){
    return model('time'+h+','+minute,b=>{
      const y=2.92;
      b.ball(0,y,.143,.649,ink,0,.649,.129);
      b.ring(0,y,.233,.652,.033,gold);
      b.ring(0,y,.284,.558,.013,lamps[h],2);
      for(let i=0;i<12;i++){
        const a=i*tau/12;
        b.box(.488*Math.sin(a),y+.488*Math.cos(a),.292,.029,i%3?.061:.115,.021,gold,1,[0,0,-a]);
      }
      for(const [length,a] of [[.313,pi*h+minute*tau/144],[.458,minute*tau/12]])
        b.rod([0,y,.31],[length*Math.sin(a),y+length*Math.cos(a),.31],.022,lamps[h],2);
      b.ball(0,y,.333,.046,gold,1);
      b.rod([0,1.87,.18],[0,2.31,.18],.021,gold);
      b.ring(0,1.83,.19,.175,.022,gold);
      b.ball(0,1.83,.18,.127,lamps[h],2);
    });
  }
  function planet(h){
    return model('planet'+h,(b,g)=>{
      b.ball(0,3.54,0,1.14,lamps[h],2);
      // The circular engraving from the painted sky has escaped the frame.
      for(const r of [1.24,1.31,1.77])b.ring(0,3.54,0,r,.018,gold);
      for(let j=0;j<48;j++){
        const a=tau*j/48,x=Math.sin(a),y=Math.cos(a);
        b.rod([x*1.36,3.54+y*1.36,0],[x*(j%4?1.44:1.66),3.54+y*(j%4?1.44:1.66),0],.012,gold);
        const at=t=>[2.37*Math.sin(t),3.58+.62*Math.sin(t)+.18*Math.cos(t),1.53*Math.cos(t)];
        b.rod(at(a),at(a+tau/48),.012,0xffefb9,2);
        if(j%8===0)b.ball(...at(a),.127,ink,1);
      }
      for(const s of [-1,1])glow(g,0,3.54,s*1.13,1.55,lamps[h],.43);
      for(let j=0;j<7;j++)b.ring(0,.038,0,1.11+j*.14,.008,gold,1,true);
    });
  }
  // A physical memory of the last unseen hour. Each dial is a single
  // guarded object so the orbits cannot advance piecemeal in peripheral vision.
  function orrery(h){
    return model('dial'+h,(b,g)=>{
      b.cylinder(0,1.19,0,.074,.19,.28,gold,1);
      b.rod([0,1.26,0],[0,1.98,0],.042,gold);
      const y=2.02;
      b.ball(0,y,0,.396,lamps[h],2);
      for(const r of [.61,.87,.942])b.ring(0,y,0,r,.016,gold);
      for(let j=0;j<48;j++){
        const a=tau*j/48,x=Math.sin(a),v=Math.cos(a);
        b.rod([x*.871,y+.871*v,0],[x*(j%4?.917:1),y+v*(j%4?.917:1),0],.009,gold);
        for(const s of [-1,1]){
          const at=t=>[1.21*Math.cos(t),y+s*.48*Math.cos(t),.65*Math.sin(t)];
          b.rod(at(a),at(a+tau/48),.011,s<0?gold:0xffe3a0,1);
          if((j+h*4)%24===0)b.ball(...at(a),s<0?.089:.059,s<0?gold:lamps[h],s<0?1:2);
        }
      }
      for(let j=0;j<3;j++){
        const a=h*1.4+j*tau/3+.36;
        const bird=put(g,Interior.crane(),1.06*Math.cos(a),y+.44*Math.cos(a),.73*Math.sin(a),-a-.77,.322,.322,.322);
        bird.rotation.z=.29*Math.sin(a);
      }
      glow(g,0,y,.41,1.47,lamps[h],.53);
    });
  }
  return {put,deck,span,pillar,pendant,floor,fish,pilgrim,light,lamps,clock,planet,orrery};
})();
