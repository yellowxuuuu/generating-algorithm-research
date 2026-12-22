"use strict";
const Dwelling=(()=>{
  const {Batch,ball,drum,leaf}=Joinery,T=THREE;
  const H=3.26,oak=0xae7243,dark=0x462922,black=0x202831,brass=0xc99147,cream=0xf9e4bf,white=0xf1e7da;
  const ember=[2.62,1.43,.53],milk=[1.74,1.16,.78];
  const fabrics=[0xb25232,0x27605e,0x697646,0xcd8543,0x416985,0xd4b491,0x785653];
  const water=0x386468;
  function build(v,mat,seed,details=null){
    const b=new Batch(),box=(...a)=>b.box(...a);
    const cyl=(x,y,z,w,h,c,k=0)=>b.add(drum,x,y,z,w,h,w,c,k);
    const orb=(x,y,z,w,h,d,c,tilt=0,k=0)=>b.add(ball,x,y,z,w,h,d,c,k,tilt);
    const rng=Rooms.random(v.seed??(seed^(Math.abs(v[0]*86+v[1]*11)*1e6|0)));
    const choose=arr=>Home.pick(arr,rng);
    const textile=choose(fabrics),on=v.on;
    const r=Veil.box(v),[cx,cz]=Life.mid(r);
    const art=(x,y,z,w,h,c,theta=0)=>b.add(leaf,x,y,z,w,h,.044,c,0,theta);
    function cup(x,y,z){
      cyl(x,y+.057,z,.098,.114,white);cyl(x,y+.116,z,.084,.008,dark);
      orb(x+.052,y+.065,z,.058,.052,.026,white);
    }
    function plant(x,y,z,s){
      cyl(x,y+.14*s,z,.346*s,.28*s,choose([0xca7540,cream,0x385753]));
      cyl(x,y+.26*s,z,.378*s,.06*s,brass,9);cyl(x,y+.292*s,z,.347*s,.009*s,0x2a1e14);
      for(let i=0;i<11;i++){
        const angle=(rng()-.5)*.96,h=(.3+rng()*.46)*s;
        const d=(rng()-.5)*.25*s;
        art(x-Math.sin(angle)*h*.44,y+.27*s+Math.cos(angle)*h*.44,z+d,
          .175*s,h,choose([0x347555,0x517944,0x225644,0x98a63d]),angle);
      }
    }
    function lamp(x,y,z,h,on){
      cyl(x,y+.024,z,.24,.048,brass,9);
      cyl(x,y+h/2,z,.027,h,black);
      cyl(x,y+h,z,.337,.271,on?ember:cream,on?5:10);
      cyl(x,y+h+.143,z,.344,.022,brass,9);
      cyl(x,y+h-.143,z,.344,.022,brass,9);
    }
    function book(x,y,z,w=.28,cover=choose(fabrics)){
      box(x,y+.025,z,w,.05,.213,cover,10);
      box(x,y+.025,z+.013,w-.02,.035,.2,cream);
    }
    function legs(w,d,z,h){
      for(const i of [-1,1])for(const j of [-1,1])
        box(i*(w/2-.069),h/2,z+j*(d/2-.062),.052,h,.052,dark,1);
    }
    function room(){
      const w=v[2]-v[0],d=v[3]-v[1];
      b.region=[-w/2,-d/2,w/2,d/2];
      box(0,-.06,0,w,.12,d,choose([0xbf905c,0xb48251,0xb57b49,0xc19264]),3);
      box(0,H+.06,0,w,.12,d,choose([0xd1c4aa,0xeed4b5,0xb19174]),8);
      if(rng()<.52){
        const rw=Math.min(3.77,w*.62),rd=Math.min(3.1,d*.57),x=(rng()-.5)*.8,z=(rng()-.5)*.7;
        b.region=[x,z,rw,rd];box(x,.004,z,rw,.008,rd,textile,4);
      }
      b.region=[0,0,0,0];
      const x=(rng()-.5)*.77,z=(rng()-.5)*.7;
      if(rng()<.66){
        cyl(x,2.999,z,.018,.52,dark);
        cyl(x,2.895,z,.133,.134,brass,9);
        orb(x,2.692,z,.592,.427,.592,milk,0,5);
        cyl(x,2.49,z,.144,.052,dark);
      }else for(const j of [-1,1]){
        cyl(x+j*.97,3.215,z,.315,.089,walnut());
        cyl(x+j*.97,3.165,z,.265,.016,ember,5);
      }
    }
    function walnut(){return 0x683e29;}
    function wall(){
      const len=v.hi-v.lo,d=v.door,mid=(v.hi+v.lo)/2;
      b.face(v.a,0,0,v.a?1:-1);
      const paint=choose([0xf4e7ca,0xe2e2d4,0xa8bcae,0xc6c8ac,0xe4b291,0xf1dfbb]);
      const trim=choose([0x356058,0x733a26,0x9c6236,0x4c5b68]);
      const end=len/2;
      if(v.sky!=null){
        b.region=[v.sky/1e6,on?1:0,0,0];
        box(0,1.71,0,len,.01+2.16,.156,cream,6);
        b.region=[0,0,0,0];
        box(0,.366,0,len,.732,.18,trim,1);box(0,2.981,0,len,.558,.177,paint);
        box(0,.731,0,len,.068,.291,oak,2);box(0,2.726,0,len,.094,.21,dark,2);
        box(0,2.38,0,len,.053,.187,oak,2);
        const n=Math.ceil(len/1.18);
        for(let i=0;i<=n;i++)box((len-.11)*(i/n-.5),1.71,0,.092,2.05,.221,dark,1);
        for(const s of [-1,1])for(let i=0;i<4;i++)
          box(s*(end-.1-.043*i),1.71,0,.053,1.93,.233+.017*(i%2),cream,10);
      }else{
        for(const [l,h] of d?[[-end,d.lo-mid],[d.hi-mid,end]]:[[-end,end]]){
          const x=(l+h)*.5,w=h-l;b.region=[x,1.94,0,w>2.33?-1:0];
          box(x,1.63,0,w,H,.16,paint);
          box(x,.327,0,w,.654,.18,trim,1);
          box(x,.668,0,w,.05,.207,oak,2);
          box(x,.702,0,w,.014,.216,brass,9);
          if(w>1.81&&rng()<.32){
            const fw=Math.min(w-.54,1.36);
            for(const s of [-1,1]){
              box(x,1.842,s*.098,fw,.976,.048,dark,2);
              b.region=[x,1.842,fw-.123,.843];
              box(x,1.842,s*.127,fw-.123,.843,.017,[.93,.86,(v.seed%997)/997],7);
            }
          }
        }
        b.region=[0,0,0,0];
        if(d){
          const w=d.hi-d.lo,x=(d.lo+d.hi)/2-mid;
          for(const sign of [-1,1]){
            const p=x+sign*(w*.5+.052);
            box(p,1.63,0,.111,H,.24,dark,1);
            box(p,.132,0,.13,.264,.273,brass,9);
            box(p,1.21,0,.048,2.42,.25,oak,1);
          }
          box(x,2.422,0,w+.201,.154,.253,dark,2);
          box(x,2.77,0,w,.59,.103,[.92,.57,.28],5);
          const n=Math.ceil(w/.205);
          for(let i=1;i<n;i++)box(x+w*(i/n-.5),2.76,0,.033,.62,.144,oak,1);
          box(x,2.944,0,w,.045,.182,oak,2);
          box(x,3.141,0,w,.238,.17,dark,1);
        }
      }
      b.region=[0,0,0,0];
      box(0,3.16,0,len,.2,.216,dark,2);
      box(0,3.051,0,len,.019,.215,[1.075,.598,.209],5);
      if(!d)box(0,.055,0,len,.11,.217,dark,2);
    }
    function chair(x,z,s){
      for(const i of [-1,1])for(const j of [-1,1])
        box(x+i*.186,.226,z+j*.17,.042,.452,.042,dark,1);
      box(x,.455,z,.46,.082,.424,textile,10);
      for(const i of [-1,1])box(x+i*.19,.654,z+s*.199,.034,.453,.044,oak,1);
      box(x,.829,z+s*.199,.443,.166,.045,oak,2);
    }
    function furnish(){
      const {w,d,a,sign,kind}=v;
      b.face(a,-sign*d/2,0,sign);
      const x=w*.5;
      if(kind==="desk"){
        const lit=on!==!!(v.seed%2);
        legs(w,.63,.333,.74);
        if(lit)b.region=Rooms.point(a,sign*(.29-d/2),-.547*sign*(a?1:-1)).concat([0,0]);
        box(0,.758,.34,w,.069,.658,oak,lit?11:2);
        b.region=[0,0,0,0];lamp(-.565,.793,.254,.531,lit);
        book(.51,.793,.25);book(.466,.846,.25);cup(.558,.794,.502);
        box(.007,.799,.429,.488,.012,.341,white);
        box(.063,.816,.51,.188,.015,.02,dark);
        chair((rng()-.5)*.32,.923,1);
      }else if(kind==="sofa"||kind==="seat"){
        legs(w,d,.5*d,.231);
        box(0,.288,d/2,w,.211,d-.02,dark,2);
        box(0,.659,.114,w,.674,.212,textile,10);
        const n=kind==="seat"?1:3;
        for(let i=0;i<n;i++){
          const k=(w-.232)/n,u=k*(i+.5-n/2);
          box(u,.45,d*.57,k-.016,.175,d*.773,textile,10);
          orb(u,.781,.25,k,.57,.271,textile,0,10);
        }
        for(const s of [-1,1])box(s*(x-.062),.496,d/2,.124,.442,d-.02,textile,10);
        if(w>1)orb((rng()>.5?-1:1)*.683,.729,.431,.492,.463,.202,choose(fabrics),.27,10);
        if(w>1&&on)box(.08,.547,.583,.634,.021,.629,cream,10);
      }else if(kind==="tea"){
        legs(w,d,.32,.36);box(0,.391,.32,w,.065,d,walnut(),2);
        cup(.391,.424,.26);book(-.334,.424,.347,.363);
        if(on)book(-.029,.426,.347,.235);
        else book(-.309,.476,.347,.235);
        cyl(.098,.447,.222,.237,.044,cream);
        for(let i=0;i<3;i++)orb(.044+.051*i,.506,.182+.071*(i%2),.088,.082,.088,0xe49233);
      }else if(kind==="bed"){
        box(0,.236,d/2,w,.358,d,walnut(),2);
        box(0,.63,.069,w,.98,.136,oak,1);
        box(0,.469,1.142,w-.052,.247,2.044,white,10);
        for(const s of [-1,1])orb(s*.416,.638,.514,.786,.203,.529,cream,0,10);
        const len=on?.851:1.377;
        box(0,.624,2.172-len/2,w-.027,.169,len,textile,10);
        box(0,.716,2.283-len,w-.017,.058,.19,white,10);
        for(let i=0;i<3;i++)box(0,.714,2.021-i*.052,w-.065,.008,.018,cream);
      }else if(kind==="night"||kind==="chest"){
        const tall=kind==="chest",h=tall?.85:.609,d0=tall?.491:.41;
        legs(w,d0,d0/2,.15);box(0,(h+.127)/2,d0/2,w-.03,h-.127,d0,walnut(),1);
        box(0,h,d0/2,w,.052,d0+.015,oak,2);
        const n=tall?3:2,y=(h-.16)/n;
        for(let i=0;i<n;i++){
          const open=on&&tall&&i===2,z=d0+(open?.265:0);
          box(0,.15+y*(i+.5),z,w-.069,y-.012,.037,oak,2);
          box(0,.15+y*(i+.5),z+.029,.113,.026,.035,brass,9);
          if(open){
            box(0,.16+y*i,z-.14,w-.08,.032,.27,dark,2);
            for(const s of [-1,1])box(s*(x-.055),.21+y*i,z-.14,.026,.14,.27,oak,1);
            book(-.19,.185+y*i,z-.146,.28,water);book(.127,.184+y*i,z-.143,.28,0xb65c39);
          }
        }
        if(tall){plant(-.279,h+.027,.233,.587);book(.262,h+.027,.252);book(.282,h+.078,.25);}
        else lamp(0,h+.026,.211,.394,on!==!!(v.seed%2));
      }else if(kind==="closet"||kind==="shelf"){
        const big=kind==="closet",h=big?2.29:2.13;
        box(0,h*.5,.041,w,h,.081,dark,1);
        for(const s of [-1,1])box(s*(x-.027),h/2,d/2,.054,h,d,walnut(),1);
        const n=big?3:6;
        for(let i=0;i<=n;i++){
          const y=.074+(h-.113)*i/n;
          box(0,y,d/2,w,.052,d,oak,2);
          if(i===n)break;
          for(let t=-x+.125;t<x-.098;){
            const dx=.035+rng()*.078,bh=.173+rng()*.118;
            if(big)box(t,y+.293,.272,dx,.48,.278,choose(fabrics),10);
            else{
              box(t,y+.025+bh/2,.277,dx,bh,.226,choose(fabrics),10);
              box(t,y+.098,.395,dx*.85,.013,.012,cream);
            }
            t+=dx+.016+(rng()<.16?.166:0);
          }
        }
        if(big){
          box(-x/2,1.156,d-.103,x-.041,2.19,.04,oak,1);
          box(on?-x/2:x/2,1.156,d-.053,x-.041,2.19,.044,walnut(),1);
          box((on?-x:0)+.113,1.2,d-.025,.036,.4,.028,brass,9);
        }
      }else if(kind==="lamp")lamp(0,0,d/2,1.51,on!==!!(v.seed%2));
      else if(kind==="fern")plant(0,.012,d/2,.99);
      else if(kind==="rack"){
        for(const s of [-1,1]){box(s*.513,.903,.23,.04,1.782,.04,oak,1);box(s*.513,.037,.26,.16,.072,.461,dark);}
        box(0,1.766,.23,1.124,.058,.041,brass,9);
        for(let i=0;i<5;i++){
          const u=-.357+i*.158;
          box(u,1.626,.23,.02,.287,.023,black);
          box(u,1.014,.242,.133,.969,.402,choose(fabrics),10);
        }
        for(let i=0;i<2;i++)orb(.168+i*.172,.068,.248,.146,.134,.303,cream);
      }else if(kind==="sink"||kind==="range"){
        const cook=kind==="range";
        box(0,.478,d/2,w,.862,d-.088,water,1);
        for(const i of [-1,1]){
          box(i*x*.5,.481,d-.052,x-.031,.762,.041,oak,1);
          box(i*.097,.69,d-.019,.031,.147,.033,brass,9);
        }
        box(0,.926,d/2,w,.067,d,cream);
        if(cook){
          box(0,.971,.356,1.02,.024,.45,black);
          for(const i of [-1,1])cyl(i*.269,.998,.351,.357,.035,on?ember:0x44464a,on?5:9);
          cyl(-.263,1.122,.351,.298,.208,water);cyl(-.263,1.233,.351,.311,.029,brass,9);
          cyl(-.263,1.27,.351,.069,.066,dark);
          box(0,1.973,.249,1.15,.217,.48,black);
        }else{
          box(0,.971,.371,.724,.028,.43,black);
          cyl(0,1.149,.097,.037,.381,brass,9);
          box(0,1.33,.194,.037,.04,.209,brass,9);
          if(on)cyl(0,1.143,.278,.017,.338,0x79cbdb);
          for(let i=0;i<4;i++)cyl(.555,.98+i*.029,.361,.257,.03,white);
          plant(-.611,.96,.321,.527);
          box(0,1.97,.178,w,.592,.334,water,1);
          for(const i of [-1,1])box(i*x*.5,1.963,.351,x-.03,.524,.032,cream);
        }
      }else if(kind==="dine"){
        legs(1.467,.87,.98,.733);box(0,.76,.98,1.56,.065,.93,oak,2);
        for(const s of [-1,1])for(const i of [-1,1]){
          chair(i*.402,.98+s*.708,s);
          cyl(i*.39,.809,.98+s*.25,.276,.032,white);
          if(rng()<.66)cup(i*.599,.795,.98+s*.163);
        }
        plant(0,.795,.98,.494);
      }else{
        legs(w,d,.27,.832);
        for(const y of [.167,.492,.851]){
          box(0,y,.27,w,.057,d,walnut(),2);
          for(const i of [-1,1])cyl(i*.215,y+.126,.28,.21,.191,choose([cream,brass,water]),9);
        }
      }
    }
    if(v.kind)furnish();else if(v.a!==undefined)wall();else room();
    if(details)details(b,v);
    const mesh=b.mesh(mat);mesh.position.set(cx,0,cz);mesh.userData.part=v;
    mesh.userData.flash=0;
    mesh.onBeforeRender=(_r,_s,_c,_g,m)=>{
      if(m.uniforms?.flash){m.uniforms.flash.value=mesh.userData.flash;m.uniformsNeedUpdate=true;}
    };
    return mesh;
  }
  const action=v=>v.sky!=null||["desk","tea","sofa","bed","night","chest","closet","lamp","sink","range"].includes(v.kind);
  return {build,action};
})();
