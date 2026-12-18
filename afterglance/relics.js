// The museum's visual vocabulary: eyes ask to be seen, dark sockets count
// observations, and matching floor inlays connect two physical locations.
const Relics=(()=>{
  const {Batch,group,glow,tau,pi}=Atelier;
  const gold=0xecbb64, dark=0x102231, brass=0x956239, pearl=0xffefb7;
  const tones=[0xffca6d,0xff97aa,0xff9646,0x6ffad1,0xc4a1ff];
  const empty=()=>new THREE.Group();
  const cache=new Map();
  function piece(key,build){
    if(!cache.has(key)){
      const b=new Batch(),g=empty();
      build(b,g);
      b.finish(g);cache.set(key,g);
    }
    return cache.get(key).clone();
  }
  function eye(b,x,y,z,r,color){
    b.ball(x,y,z,r*1.17,dark,0,.68*r,.089*r);
    for(const s of [-1,1]){
      const at=i=>[x+(i/8-1)*r,y+s*.5*r*Math.sin(i*pi/16),z+.11*r];
      for(let j=0;j<16;j++)b.rod(at(j),at(j+1),r*.043,pearl,2);
      for(let j=-1;j<=1;j++)
        b.rod([x+r*j*.41,y+s*r*.51,z],[x+r*j*.6,y+s*r*(j===0?.94:.78),z],r*.027,gold);
    }
    b.ball(x,y,z+.14*r,r*.364,color,2,r*.364,r*.055);
    b.ball(x,y,z+.195*r,r*.196,dark,0,r*.196,r*.055);
    b.ball(x-.08*r,y+.13*r,z+.255*r,r*.068,pearl,2);
  }
  function seal(i){
    return piece('seal'+i,b=>{
      for(let k=0;k<12;k++){
        const a=tau*k/12,dx=Math.sin(a),dz=Math.cos(a);
        const at=(r,h)=>[r*dx,h,r*dz];
        b.rod(at(.65,1.06),at(.65,2.21),.014,brass);
        b.rod(at(.65,2.21),at(.36,2.57),.016,gold);
        b.rod(at(.36,2.57),at(.09,2.675),.014,gold);
        b.ball(...at(.65,2.21),.032,tones[i],2);
      }
      for(const [r,h] of [[.65,1.12],[.65,2.21],[.36,2.57]])
        b.ring(0,h,0,r,.022,gold,1,true);
      b.ball(0,2.7,0,.088,gold,1,.14);
      for(const sign of [-1,1])eye(b,0,1.39,sign*.668,.326,tones[i]);
    });
  }
  function guide(i,state){
    return piece('guide'+i+state,(b,g)=>{
      const c=tones[i];
      b.ring(0,3.75,.23,.373,.022,gold);
      for(const s of [-1,1]){
        b.rod([.22*s,4.47,.23],[.22*s,4.055,.23],.012,gold);
        b.rod([.4*s,3.75,.23],[.63*s,3.75,.23],.013,gold);
        b.ball(.65*s,3.75,.23,.045,c,2);
      }
      if(state===2){
        const crane=Interior.crane();crane.position.set(0,3.697,.29);crane.scale.setScalar(.349);
        crane.rotation.y=-.62;g.add(crane);
      }else if(state===0)eye(b,0,3.75,.29,.32,c);
      else {
        b.ball(0,3.75,.23,.273,dark,0,.273,.05);
        b.ball(0,3.75,.316,.086,c,2);
        for(let j=0;j<4;j++)b.box(0,3.75,.29,.053,.47,.038,c,2,[0,0,j*pi/4]);
      }
      // Stars on the threshold can be seen from either room.
      for(let j=-2;j<=2;j++){
        const d=.16-Math.abs(j)*.036;
        b.box(j*.45,.022,0,d,.007,d,state===2?pearl:c,2,[0,pi/4,0]);
      }
    });
  }
  function crane(big=false){
    const g=empty(),c=Interior.crane();
    c.position.y=1.67;c.rotation.y=-.66;
    c.scale.setScalar(big?1:.72);
    g.add(c);
    glow(g,0,1.73,0,big?1.4:.48,0xffab2a,.52);
    const b=new Batch();
    for(let j=0;j<24;j++){
      const a=tau*j/24;
      b.ball(.57*Math.cos(a),1.28+.32*Math.sin(a*3)+j*.034,.56*Math.sin(a),j%3?.009:.017,pearl,2);
    }
    return b.finish(g);
  }
  function wreath(mask){
    return piece('wreath'+mask,(b,g)=>{
      b.ring(0,1.46,0,.647,.019,gold,1,true);
      b.cylinder(0,1.25,0,.058,.13,.42,brass,1);
      b.ball(0,1.46,0,.134,gold,1);
      for(let j=0;j<4;j++){
        const a=j*pi/2,x=Math.sin(a),z=-Math.cos(a);
        b.rod([0,1.46,0],[x*.647,1.46,z*.647],.014,gold);
        b.ball(x*.645,1.46,z*.645,.076,mask&(1<<j)?tones[j+1]:dark,2);
        if(mask&(1<<j)){
          const c=Interior.crane();c.position.set(x*.625,1.715,z*.625);
          c.rotation.y=pi-a;c.scale.setScalar(.34);g.add(c);
        }
      }
    });
  }
  function blossom(stage){
    return piece('tree'+stage,b=>{
      // Branches fork once per remembered look, from a closed seed to a canopy.
      const color=tones[1];
      b.cylinder(0,1.14,0,.38,.23,.18,gold,1,12);
      const top=1.44+stage*.334;
      b.rod([0,1.21,0],[0,top,0],.067,brass);
      if(stage<3){
        b.ball(0,top+.21,0,.277,0x7c3045,0,.364,.277);
        eye(b,0,top+.21,.267,.291,color);
      }
      for(let k=-1;k<=1;k++){
        b.box(.215*k,1.228,.367,.108,.108,.04,k+1<stage?color:dark,2,[0,0,pi/4]);
      }
      for(let i=0;i<stage*4;i++){
        const a=i*2.4,s=Math.sin(a),c=Math.cos(a);
        let from=[0,1.29+i*.067,0];
        for(let j=0;j<3;j++){
          const r=(.115+stage*.054)*(j+1);
          const p=[s*r,from[1]+.16+.085*Math.cos(i+j),c*r];
          b.rod(from,p,.042-j*.011,brass,1,6);
          for(const sign of [-1,1]){
            const leaf=[p[0]+s*.162+sign*c*.126,p[1]+.173,p[2]+c*.162-sign*s*.126];
            b.tri(from,p,leaf,sign===1?0x38b68a:0x98c56d,1);
            if(j===2||stage===3){
              b.ball(...leaf,.074,j===2?color:0xffd3a1,2,.097);
              b.rod(p,leaf,.01,gold);
            }
          }
          from=p;
        }
      }
    });
  }
  // The milky-gold line continues from the undercarriage of the cage to
  // the floor sockets. The paths never replace the floor's collision surface.
  function path(points,color){
    const b=new Batch();
    for(let i=1;i<points.length;i++){
      const a=points[i-1],v=points[i],len=Math.hypot(v[0]-a[0],v[1]-a[1]);
      const count=Math.ceil(len/.26);
      for(let j=1;j<count;j++){
        const u=j/count;
        b.box(a[0]+(v[0]-a[0])*u,.031,a[1]+(v[1]-a[1])*u,.059,.013,.059,color,2,[0,pi/4,0]);
      }
    }
    return b.finish();
  }
  function pad(i){
    return piece('pad'+i,b=>{
      const col=tones[i];
      b.cylinder(0,.031,0,.826,.839,.03,dark,0,48);
      for(const [r,t,c] of [[.825,.023,gold],[.729,.016,col],[.49,.01,gold]])
        b.ring(0,.062,0,r,t,c,2,true);
      for(let j=0;j<16;j++){
        const a=j*tau/16;
        b.box(.604*Math.sin(a),.062,.604*Math.cos(a),.06,.018,j%4?.066:.155,col,2,[0,a+pi/4,0]);
      }
      for(const s of [-1,1]){
        if(i===3){
          b.ball(.137*s,.064,-.066,.089,col,2,.018,.193);
          b.ball(.137*s,.064,.179,.071,col,2,.016,.064);
        }else{
          b.ball(.119*s,.064,-.134,.073,col,2,.018,.184);
          b.ball(0,.067,.102,.21,col,2,.011,.176);
        }
        b.rod([s*.821,.048,0],[s*.821,.42,0],.016,gold);
        b.ball(s*.821,.45,0,.046,col,2);
      }
    });
  }
  function hare(){
    return piece('hare',(b,g)=>{
      const orange=tones[2];
      b.shade(0,0,1.27,1.17,.075);
      b.ball(0,.4,-.067,.292,0xe18b38,1,.356,.323);
      b.ball(0,.42,-.378,.14,pearl,2);
      b.ball(0,.678,.19,.251,orange,2,.236,.215);
      for(const s of [-1,1]){
        b.ball(s*.193,.175,.097,.114,0xda883a,1,.136,.23);
        b.ball(s*.111,.696,.381,.034,dark);
        b.ball(s*.125,.703,.407,.011,pearl,2);
        const tip=[s*.28,1.366,.08],l=[s*.012,.793,.248],r=[s*.238,.733,.22],m=[s*.15,.933,.032];
        b.tri(l,r,tip,pearl,2);b.tri(m,l,tip,gold,1);b.tri(m,tip,r,gold,1);
        b.tri([s*.073,.856,.239],[s*.201,.802,.216],[s*.247,1.25,.131],0xe45e32,2);
      }
      b.ball(0,.635,.409,.025,0x652d30);
      b.ring(0,.51,.137,.241,.019,pearl,2,true);
      glow(g,0,.707,.125,.785,0xff9824,.37);
    });
  }
  function echo(){
    return piece('echo',(b,g)=>{
      const c=tones[3];
      // A human outline made from floating cross-sections of the player's shadow.
      for(let i=0;i<32;i++){
        const y=.17+i*.037,r=.34-.19*Math.sin(i*.12);
        b.ring(0,y,0,r,.007,c,2,true);
      }
      b.ball(0,1.578,0,.175,dark,0,.22);
      b.ring(0,1.57,0,.28,.011,c,2);
      eye(b,0,1.578,.147,.164,c);
      for(const s of [-1,1]){
        b.rod([s*.25,1.27,0],[s*.39,.84,.13],.034,c,2);
        b.ball(s*.39,.81,.14,.054,pearl,2);
      }
      glow(g,0,1.29,0,1.44,0x66ffcd,.46);
    });
  }
  function arrows(sign) {
    return piece('arrow'+sign,b=>{
      for(const s of [-1,1]){
        for(let i=0;i<3;i++){
          const y=2.51+.31*i;
          for(const d of [-1,1])b.rod([.74*s+.134*d,y-.14*sign,0],[s*.74,y,0],.02,tones[4],2);
        }
      }
    });
  }
  function gravity(){
    const g=empty(),b=new Batch();
    for(const s of [-1,1]){
      b.rod([.67*s,1.11,0],[.67*s,1.77,0],.029,gold);
      b.ball(.67*s,1.79,0,.069,tones[4],2);
    }
    b.ring(0,1.11,0,.519,.021,tones[4],2,true);
    eye(b,0,1.31,.444,.303,tones[4]);
    return b.finish(g);
  }
  return {empty,eye,seal,crane,guide,wreath,blossom,path,pad,hare,echo,arrows,gravity,tones};
})();

