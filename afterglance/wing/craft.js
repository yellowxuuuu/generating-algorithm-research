"use strict";
// A single draw call per piece of furniture. Each patch owns a private
// random stream and a contiguous run of actual vertices in the shared batch.
const Marquetry=(()=>{
  const {Batch,ball,leaf,drum}=Joinery,T=THREE,pi=Math.PI;
  const {sin,cos}=Math;
  const oak=0x9c522d,wood=0x613221,edge=0x391f1c,ink=0x182332,gold=0xda994c,rim=0xf1bd72,
    jade=0x1f5d5a,paper=0xffe4b1,china=0xe8dabc,teal=0x237476,red=0x96362b;
  const palette=[0xb74c36,0x2c706a,0x365378,0xd19442,0x702c42,0x517255,0xb7744d];
  const tones=[0x184748,0x702e30,0xb65c31,0x295a6a,0x476341];
  // A rounded cuboid with continuous normals across the bevel.
  const soft=new T.BoxGeometry(1,1,1,4,4,4);
  const pos=soft.attributes.position,nor=soft.attributes.normal;
  for(let i=0;i<pos.count;i++){
    const p=new T.Vector3().fromBufferAttribute(pos,i);
    for(const a of ["x","y","z"])if(Math.abs(p[a])===.25)p[a]*=1.64;
    const c=p.clone().clampScalar(-.36,.36),n=p.sub(c).normalize();
    c.addScaledVector(n,.14);pos.setXYZ(i,c.x,c.y,c.z);nor.setXYZ(i,n.x,n.y,n.z);
  }
  const ring=new T.TorusGeometry(.457,.043,6,24);
  const spin=(pts,n=16)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n);
  const vase=spin([[.31,0],[.34,.05],[.31,.12],[.5,.37],[.49,.6],[.44,.68],[.22,.83],[.23,.96],[.27,1],[.19,1],[.17,.86],[0,.81]]);
  const turned=spin([[.28,0],[.42,.025],[.42,.07],[.23,.1],[.34,.18],[.35,.22],[.24,.26],[.42,.74],[.5,.77],[.5,.82],[.38,.85],[.42,1]],12);
  const shade=spin([[0,-.5],[.50,-.5],[.32,.5],[0,.5]],24);
  function build(v,mat,changes=new Map(),station=-1){
    const {w,d,a,sign,kind,x:cx,z:cz}=v;
    const b=new Batch(),parts=new Map(),x=w*.5;
    b.face(a,-sign*d/2,0,sign);
    let rand=Rooms.random(v.seed);
    const pick=arr=>Home.pick(arr,rand);
    const cloth=pick(tones),on=!!v.on;
    function part(key,draw){
      let seed=v.seed;
      for(let i=0;i<key.length;i++)seed=Math.imul(seed^key.charCodeAt(i),16777619);
      const old=rand,start=b.vertices.length,first=b.indices.length;
      rand=Rooms.random(seed^(changes.get(key)||0));
      draw();rand=old;
      const volume=[Infinity,Infinity,-Infinity,-Infinity,Infinity,-Infinity];
      const V=b.vertices;
      for(let i=start;i<V.length;i+=14){
        const X=V[i]+cx,Y=V[i+1],Z=V[i+2]+cz;
        volume[0]=Math.min(volume[0],X);volume[1]=Math.min(volume[1],Z);
        volume[2]=Math.max(volume[2],X);volume[3]=Math.max(volume[3],Z);
        volume[4]=Math.min(volume[4],Y);volume[5]=Math.max(volume[5],Y);
      }
      if(V.length>start)parts.set(key,{volume,key,owner:v,first,end:b.indices.length,start:start/14,stop:V.length/14});
    }
    const box=(...args)=>b.box(...args);
    const round=(...args)=>b.add(soft,...args);
    const cyl=(u,y,z,W,h,c,m=0)=>b.add(drum,u,y,z,W,h,W,c,m);
    const orb=(u,y,z,W,H,D,c,t=0,m=0)=>b.add(ball,u,y,z,W,H,D,c,m,t);
    const bead=(...args)=>b.add(leaf,...args);
    const band=(u,y,z,W,c=gold)=>cyl(u,y,z,W,.009,c,9);
    function foot(u,z,h,t=.085){
      b.add(turned,u,0,z,t,h,t,wood,1);
      cyl(u,h*.1,z,t*.63,.032,gold,9);
      cyl(u,h*.79,z,t*1.02,.026,gold,9);
    }
    function feet(W,D,z,h,t){
      for(const s of [-1,1])for(const i of [-1,1])foot(s*(W/2-.078),z+i*(D/2-.076),h,t);
    }
    function surface(y,W,D,z){
      box(0,y-.083,z,W-.055,.098,D-.058,wood,1);
      box(0,y-.059,z,W-.027,.012,D-.029,gold,9);
      box(0,y-.027,z,W,.054,D,oak,2);
      box(0,y-.006,z,W+.002,.009,D+.002,wood,2);
    }
    function panel(u,y,z,W,H,col){
      box(u,y,z,W,H,.042,col,1);
      box(u,y,z+.024,W-.056,H-.054,.01,wood,2);
      box(u,y,z+.032,W-.083,H-.08,.01,col,2);
      for(const t of [-1,1]){
        box(u+t*(W/2-.04),y,z+.038,.006,H-.075,.006,gold,9);
        box(u,y+t*(H/2-.04),z+.038,W-.075,.006,.006,gold,9);
      }
    }
    function pull(u,y,z){
      orb(u,y,z,.061,.062,.023,gold,0,9);
      b.add(ring,u,y-.032,z+.022,.081,.078,.09,rim,9);
      bead(u,y,z+.02,.026,.026,.04,gold,9);
    }
    function volume(u,y,z,W,c){
      const h=.034+rand()*.031;
      box(u,y+h*.5,z,W,h,.193,c,10);
      box(u,y+h*.5,z+.012,W-.018,h*.72,.19,paper);
      box(u-W*.5+.01,y+h*.5,z+.103,.016,h,.008,gold,9);
      return h;
    }
    function books(u,y,z,n=3){
      for(let i=0;i<n;i++)y+=volume(u+rand()*.039-.02,y,z,.23+rand()*.085,pick(palette));
    }
    function pottery(u,y,z,W,H){
      const col=pick([china,teal,0x375477,0x94372c]);
      b.add(vase,u,y,z,W,H,W,col,12);
      band(u,y+H*.62,z,W*.971);band(u,y+H*.97,z,W*.52);
      cyl(u,y+H*.02,z,W*.67,.014,wood);
    }
    function sprig(u,y,z,S,i){
      const turn=i*2.4+rand()*.31;
      const A=(.28+rand()*.89)*(i===0?.33:1),H=S*(.55+rand()*.4);
      const locate=(t)=>[u-sin(A)*H*t*cos(turn),y+cos(A)*H*t,z+sin(A)*H*t*sin(turn)];
      b.add(drum,...locate(.48),.006,H,.006,0x48603b,0,A,turn);
      const col=pick([0x5b803a,0x244b35,0x4a7540,0x9ea247,0x185441]);
      bead(...locate(.79),S*.25,H*.64,S*.068,col,15,A,turn);
      if(rand()<.39){
        const [U,Y,Z]=locate(1);
        const C=pick([0xf5a326,0xcf4c2d,paper,0xe57c83]);
        for(let j=0;j<5;j++){
          const t=2*pi*j/5;
          bead(U+cos(t)*S*.063,Y+S*.018,Z+sin(t)*S*.063,S*.118,S*.16,S*.097,C,0,.57,-t);
        }
        bead(U,Y+S*.072,Z,S*.079,S*.045,S*.079,rim,9);
      }
    }
    function plant(name,u,y,z,S){
      pottery(u,y,z,.34*S,.4*S);
      for(let i=0;i<7;i++)part(name+i,()=>sprig(u,y+.36*S,z,.36*S,i));
    }
    function pot(u,y,z,scale=1){
      pottery(u,y,z,.153*scale,.17*scale);
      for(let j=0;j<5;j++)sprig(u,y+.15*scale,z,.15*scale,j);
    }
    function cup(u,y,z){
      const C=pick([paper,jade,red,0x3d6087]);
      cyl(u,y+.009,z,.161,.015,china,12);band(u,y+.017,z,.155);
      cyl(u,y+.067,z,.108,.094,C,12);band(u,y+.114,z,.112);
      cyl(u,y+.118,z,.096,.004,rand()<.5?0x55281c:0xa2713b,12);
      b.add(ring,u+.061,y+.072,z,.07,.076,.1,C,12);
      band(u,y+.043,z,.11);
    }
    function clock(u,y,z,s){
      box(u,y+s*.075,z,s*.94,s*.15,.115,wood,1);
      orb(u,y+s*.54,z,s,s,.107,gold,0,9);
      orb(u,y+s*.54,z+.028,s*.86,s*.86,.075,paper);
      for(let i=0;i<12;i++){
        const a=i*pi/6;
        box(u-sin(a)*s*.375,y+(.54+cos(a)*.375)*s,z+.061,.006,s*.07,.009,edge,0,a);
      }
      for(const l of [.28,.19]){
        const a=rand()*pi*2;
        box(u-sin(a)*s*l*.5,y+(.54+cos(a)*l*.5)*s,z+.069,.009,s*l,.007,ink,0,a);
      }
    }
    function lamp(u,y,z,h,lit){
      cyl(u,y+.024,z,.234,.048,wood,2);
      band(u,y+.047,z,.216);cyl(u,y+h*.5,z,.025,h,gold,9);
      b.add(turned,u,y+.036,z,.115,h*.48,.115,jade,12);
      orb(u,y+h-.126,z,.081,.1,.081,gold,0,9);
      b.add(shade,u,y+h,z,.367,.244,.367,lit?[3.2,1.73,.59]:paper,lit?5:10);
      band(u,y+h-.12,z,.363);band(u,y+h+.12,z,.237);
      for(let i=0;i<16;i++){
        const t=i*pi/8;
        box(u+.15*cos(t),y+h,z-.15*sin(t),.006,.251,.006,oak,2,.258,t);
      }
      cyl(u+.108,y+h-.18,z,.006,.19,gold,9);
      bead(u+.108,y+h-.286,z,.024,.047,.024,gold,9);
      bead(u,y+h+.145,z,.036,.057,.036,gold,9);
    }
    function lampDetails(u,y,z,h){
      // The shade and the base can evolve separately, while the switch
      // and the lamp's pole stay with the support.
      part("finial",()=>{
        b.add(vase,u,y+h*.15,z,.072+rand()*.085,.27*h,.072+rand()*.087,pick(palette),12);
      });
      part("fringe",()=>{
        const n=8+(rand()*8|0),c=pick(palette);
        for(let i=0;i<n;i++){
          const a=i*pi*2/n;
          bead(u+.176*cos(a),y+h-.14,z+.176*sin(a),.021,.033+rand()*.043,.021,c,9);
        }
      });
    }
    function chair(u,z,s){
      for(const i of [-1,1])for(const j of [-1,1]){
        box(u+i*.18,.222,z+j*.161,.037,.44,.037,wood,1);
        box(u+i*.18,.05,z+j*.161,.038,.061,.038,gold,9);
      }
      box(u,.426,z,.443,.045,.395,wood,2);
      round(u,.481,z,.464,.088,.416,cloth,10);
      for(const i of [-1,1])box(u+i*.19,.654,z+s*.181,.036,.46,.036,wood,1);
      for(let i=-2;i<=2;i++)box(u+i*.062,.667,z+s*.187,.022,.31,.02,oak,1);
      round(u,.838,z+s*.184,.447,.119,.062,wood,2);
      box(u,.816,z+s*.184,.445,.009,.064,gold,9);
    }
    function shelfBay(u,y,z,W,H){
      const style=rand();
      if(style<.14)clock(u,y,z,.208);
      else if(style<.29)pottery(u,y,z,.156,H*(.56+rand()*.31));
      else if(style<.42)books(u,y,z,2+(rand()*2|0));
      else{
        let left=u-W/2+.014;
        while(left<u+W/2-.069){
          const width=.038+rand()*.036,h=H*(.58+.35*rand()),U=left+width/2;
          box(U,y+h*.5,z,width,h,.193,pick(palette),10);
          for(const j of [.14,.86])box(U,y+h*j,z+.098,width*.86,.009,.006,gold,9);
          box(U,y+h*.56,z+.098,width*.55,.035,.005,paper);
          left+=width+.005;
        }
      }
    }
    function pillow(key,u,y,z,W,H,tilt){
      part(key,()=>{
        const t=tilt+(rand()-.5)*.34,C=pick(palette);
        round(u,y,z,W,H,.163,C,13,t);
        for(const a of [-1,1])for(const j of [-1,1]){
          const X=a*W*.36,Y=j*H*.36;
          bead(u+X*cos(t)-Y*sin(t),y+X*sin(t)+Y*cos(t),z+.08,.021,.022,.019,gold,9);
        }
      });
    }

    if(kind==="desk"){
      const lit=station===0?!on:on!==!!(v.seed%2);
      feet(w,.66,.341,.705,.115);surface(.792,w,.68,.345);
      for(const t of [-1,1]){
        panel(.53*t,.634,.623,.433,.163,wood);pull(.53*t,.645,.67);
      }
      box(0,.795,.368,.91,.006,.487,gold,9);
      box(0,.799,.368,.891,.005,.469,jade,10);
      lamp(-.593,.792,.284,.559,lit);lampDetails(-.593,.792,.284,.559);
      part("corner",()=>rand()<.5?books(.594,.792,.477):cup(.611,.794,.462));
      plant("flower",.586,.792,.161,.495);
      if(station===0){
        box(0,.84,.25,.715,.08,.423,wood,2);
        box(0,.884,.25,.696,.012,.419,gold,9);
        box(0,.899,.25,.676,.022,.414,ink,2);
        for(let i=0;i<3;i++){
          const u=(i-1)*.225;
          cyl(u,.92,.273,.18,.023,gold,9);
          cyl(u,.935,.273,.158,.009,edge,2);
          band(u,.939,.273,.11);
        }
        for(const t of [-1,1]){
          b.add(turned,t*.316,.91,.12,.071,.611,.071,wood,1);
          orb(t*.316,1.54,.12,.081,.1,.081,gold,0,9);
        }
        b.add(ring,0,1.347,.116,.649,.596,.393,gold,9);
        b.add(ring,0,1.347,.116,.589,.532,.215,rim,9);
        for(let i=0;i<24;i++){
          const t=i*pi/12;
          bead(.256*cos(t),1.347+.225*sin(t),.122,.012,i%3?.036:.091,.014,gold,9,t-pi/2);
        }
        part("pen",()=>box(-.27+rand()*.51,.811,.565,.175,.017,.014,pick([red,ink,gold]),9,0,(rand()-.5)*.27));
      }else{
        part("letters",()=>{
          for(let i=0;i<3;i++)box(.03,.804+.005*i,.391,.336,.005,.27,paper,0,0,(rand()-.5)*.63);
          box(-.071,.827,.457,.187,.013,.015,ink,1,0,rand());
        });
        chair(0,.954,1);
      }
    }else if(kind==="shelf"||kind==="closet"){
      const big=kind==="closet",h=big?2.29:2.13;
      box(0,h/2,.046,w,h,.091,edge,1);
      for(const s of [-1,1]){
        box(s*(x-.035),h/2,d/2,.07,h,d,wood,1);
        box(s*(x-.035),h/2,d-.002,.014,h,.017,gold,9);
      }
      const n=big?3:5,step=(h-.18)/n;
      for(let i=0;i<=n;i++){
        const y=.106+i*step;
        const bay=station===1&&i===3;
        const width=bay?x-.209:w;
        for(const u of bay?[-x+width/2,x-width/2]:[0]){
          box(u,y,d/2,width,.064,d,oak,2);
          box(u,y+.013,d-.003,width,.008,.017,gold,9);
          if(bay){
            const side=Math.sign(u)*.218;
            box(side,y,d/2,.025,2*step,d,wood,1);
            box(side,y,d,.007,2*step,.01,gold,9);
          }
        }
        if(i===n)break;
        for(let j=-1;j<=1;j++){
          if(station===1&&(i===2||i===3)&&j===0)continue;
          const u=j*(w-.14)/3;
          part("bay"+i+":"+j,()=>{
            if(!big)shelfBay(u,y+.033,.265,(w-.14)/3,step-.08);
            else for(let k=-1;k<=1;k++)round(u+k*.13,y+.301,.284,.119,.519,.293,pick(palette),10);
          });
        }
      }
      box(0,h-.03,d/2,w+.028,.069,d+.034,wood,2);
      box(0,h-.071,d/2,w+.009,.013,d+.018,gold,9);
      if(big){
        for(const i of [0,1]){
          const u=(!i||on?-1:1)*x*.5,z=d-(i?.07:.151);
          panel(u,1.137,z,x-.023,2.037,i?wood:oak);
          if(i)pull(u-.276,1.12,z+.042);
        }
      }
    }else if(kind==="chest"||kind==="night"){
      const tall=kind==="chest",h=tall?.85:.61,D=tall?.498:.398,n=tall?3:2;
      feet(w,D,D/2,.173);
      box(0,(h+.097)/2,D/2,w-.027,h-.147,D-.013,wood,1);
      surface(h,w,D,D/2);
      for(let i=0;i<n;i++){
        const H=(h-.257)/n,y=.157+H*(i+.5),open=on&&tall&&i===2,z=D+.009+(open?.226:0);
        const drawer=()=>{
          panel(0,y,z,w-.086,H-.011,pick([wood,oak,red,jade]));
          const spread=rand()<.6;
          if(spread&&tall)for(const j of [-1,1])pull(j*.31,y+.021,z+.041);
          else pull(0,y+.021,z+.041);
        };
        part("drawer"+i,drawer);
        if(open){
          box(0,y-H*.43,z-.125,w-.086,.014,.25,edge);
          for(const j of [-1,1])box(j*(x-.052),y-.025,z-.125,.018,H*.69,.25,oak,2);
          for(const j of [-1,1])part("tucked"+j,()=>volume(.245*j,y-H*.43+.008,z-.123,.25,pick(palette)));
        }
      }
      if(tall){
        plant("branch",-.366,h,.236,.58);
        part("stack",()=>rand()<.5?books(.366,h,.25,2):clock(.36,h,.232,.248));
        if(station!==2)part("porcelain",()=>rand()<.5?pottery(.02,h,.275,.183,.267):cup(.02,h,.275));
        else {cyl(0,h+.028,.24,.32,.055,wood,1);band(0,h+.057,.24,.31);}
      }else{
        lamp(0,h,.206,.411,on!==!!(v.seed%2));lampDetails(0,h,.206,.411);
      }
    }else if(kind==="sofa"||kind==="seat"){
      const n=w>1?3:1;
      feet(w,d,.5*d,.25);
      box(0,.288,d/2,w,.211,d-.02,wood,1);
      box(0,.288,d/2,w+.004,.019,d-.013,gold,9);
      box(0,.66,.111,w,.687,.213,cloth,10);
      for(let i=0;i<n;i++){
        const k=(w-.251)/n,u=k*(i+.5-n/2);
        part("seat"+i,()=>{
          const c=rand()<.57?cloth:pick(tones);
          round(u,.461,d*.57,k-.008,.174,d*.78,c,10);
          box(u,.452,d*.952,k*.93,.007,.015,rim,10);
        });
        part("back"+i,()=>{
          const c=rand()<.46?cloth:pick(tones);
          round(u,.798,.241,k-.005,.606,.202,c,13,(rand()-.5)*.09);
          for(const j of [-1,1])bead(u+j*.135,.871,.348,.034,.034,.018,rim,9);
        });
      }
      for(const j of [-1,1]){
        round(j*(x-.068),.529,d*.55,.148,.431,d*.892,cloth,10);
        box(j*(x-.066),.347,d-.003,.111,.015,.019,gold,9);
      }
      if(n>1){
        for(const j of [-1,1])pillow("pillow"+j,j*.648,.751,.429,.431,.389,-j*.17);
        if(on)for(let i=0;i<3;i++)part("throw"+i,()=>{
          const c=pick(palette),u=(i-1)*.204;
          round(u,.563,.638,.218,.041,.574,c,13);
          round(u,.416,.932,.214,.287,.034,c,13);
          for(let j=-3;j<=3;j++)box(u+j*.027,.255,.933,.008,.063,.009,paper);
        });
      }else pillow("pillow",.053,.726,.41,.36,.31,.18);
    }else if(kind==="bed"){
      box(0,.231,d/2,w,.357,d,wood,2);
      box(0,.63,.07,w,.99,.136,oak,1);
      panel(0,.782,.132,w-.077,.565,jade);
      round(0,.455,1.122,w-.04,.281,2.07,paper,10);
      for(const j of [-1,1])pillow("pillow"+j,j*.416,.735,.414,.729,.317,-.087*j);
      const len=on?.974:1.424;
      round(0,.607,d-len*.5,w-.02,.17,len,cloth,10);
      // Individually quilted cells with a common undersheet and welt.
      for(let i=0;i<6;i++)for(let j=0;j<5;j++)part("quilt"+i+":"+j,()=>{
        const u=(i-2.5)*(w-.05)/6,z=d-len+(j+.5)*len/5;
        round(u,.685,z,(w-.05)/6-.004,.064+rand()*.055,len/5-.003,pick([cloth,cloth,pick(palette)]),13);
      });
      round(0,.736,d-len+.072,w-.044,.09,.171,paper,10);

    }else if(kind==="tea"||kind==="dine"||kind==="cart"){
      if(kind==="dine"){
        feet(1.5,.87,.98,.73,.113);surface(.785,1.55,.922,.98);
        box(0,.791,.98,.353,.011,.937,cloth,13);
        for(const i of [-1,1])for(const j of [-1,1]){
          const u=.411*i,z=.98+.203*j;
          chair(u,.98+j*.713,j);
          part("place"+i+":"+j,()=>{
            const c=pick([paper,china,teal]);
            cyl(u,.801,z,.289,.031,c,12);band(u,.817,z,.274);
            cyl(u,.823,z,.21,.017,c,12);
            for(const side of [-1,1])box(u+.178*side,.804,z,.014,.012,.219,rim,9);
            if(rand()<.58)for(let k=-1;k<=1;k++)orb(u+k*.047,.858,z+.017*k,.063,.057,.065,pick([red,0xdc802a,0x8d913e]));
          });
          part("beverage"+i+":"+j,()=>{
            if(rand()<.58)cup(i*.687,.785,z);
            else round(i*.682,.804,z,.119,.036,.218,pick(palette),13);
          });
        }
        plant("stem",0,.795,.98,.676);
      }else if(kind==="tea"){
        feet(w,d,.32,.361);surface(.423,w,d,.32);
        part("reading",()=>{
          if(on)for(let i=0;i<2;i++)box(-.344,.436,.34+(i-.5)*.18,.263,.022,.18,china,0,0,.21);
          else books(-.319,.423,.397,1+(rand()*3|0));
        });
        part("drink",()=>rand()<.55?cup(.384,.423,.26):pot(.383,.423,.263));
        part("fruit",()=>{
          cyl(.061,.449,.372,.228,.043,china,12);band(.061,.471,.372,.223);
          for(let i=0;i<4;i++)orb(.061+.057*cos(i*pi/2),.504,.372+.057*sin(i*pi/2),.084,.08,.084,pick([red,0xf29131,0xabbe48]));
        });
      }else{
        feet(w,d,.27,.86,.063);
        for(const y of [.169,.489,.855]){
          box(0,y,.27,w,.045,d,wood,2);
          for(let i=-1;i<=1;i++)part("tray"+i+":"+y,()=>{
            if(rand()<.5)pottery(i*.26,y+.023,.27,.173,.183+rand()*.069);
            else cup(i*.26,y+.023,.27);
          });
        }
      }
    }else if(kind==="lamp"){
      lamp(0,0,d/2,1.51,on!==!!(v.seed%2));lampDetails(0,0,d/2,1.51);
    }else if(kind==="fern"){
      plant("spray",0,.007,d/2,.94);
    }else if(kind==="rack"){
      for(const j of [-1,1]){
        cyl(j*.51,.914,.243,.031,1.78,gold,9);
        box(j*.51,.049,.26,.152,.098,.461,wood,1);
      }
      box(0,1.753,.243,1.116,.045,.041,wood,1);
      for(let i=-2;i<=2;i++)part("coat"+i,()=>{
        const u=i*.184,c=pick(palette),H=.832+rand()*.478;
        b.add(ring,u,1.704,.243,.11,.132,.092,gold,9,0,pi/2);
        round(u,1.664-H*.5,.236,.157,H,.394,c,10);
        box(u,1.548,.432,.102,.061,.012,paper,10);
        box(u,1.738-H,.236,.159,.034,.395,edge,10);
      });
    }else if(kind==="range"||kind==="sink"){
      box(0,.474,d/2,w,.855,d-.094,jade,1);
      for(const j of [-1,1]){
        part("door"+j,()=>{
          panel(j*x*.5,.477,d-.074,x-.025,.743,pick([jade,wood,oak]));
          pull(j*.109,.688,d-.028);
        });
      }
      box(0,.926,d/2,w,.067,d,paper,12);
      if(kind==="range"){
        box(0,.973,.36,1.007,.025,.448,ink,9);
        for(const i of [-1,1]){
          const u=.262*i;
          cyl(u,.998,.34,.363,.033,on?[3.1,.54,.15]:edge,on?5:9);
          part("pot"+i,()=>{
            const h=.11+rand()*.134,C=pick([jade,red,china]);
            cyl(u,1.015+h/2,.34,.285,h,C,12);
            band(u,1.018+h,.34,.306);
            if(rand()<.67){
              orb(u,1.019+h,.34,.291,.083,.291,C,0,12);
              cyl(u,1.083+h,.34,.06,.043,gold,9);
            }
            box(u+i*.192,1.019+h*.62,.34,.143,.034,.047,wood,1);
          });
        }
        box(0,1.949,.251,1.125,.202,.469,ink,1);
        box(0,1.878,.251,1.132,.016,.473,gold,9);
      }else{
        box(0,.976,.371,.721,.031,.431,ink,9);
        cyl(0,1.149,.106,.042,.381,gold,9);
        box(0,1.342,.197,.042,.04,.219,gold,9);
        if(on)cyl(0,1.151,.278,.024,.335,0x75c9cc,12);
        part("bowl",()=>{
          const n=1+(rand()*6|0);
          for(let i=0;i<n;i++)cyl(.566,.978+i*.03,.361,.254,.028,pick([teal,paper]),12);
        });
        plant("herb",-.566,.965,.32,.596);
        box(0,1.971,.162,w,.589,.321,wood,1);
        for(const i of [-1,1])part("upper"+i,()=>{
          panel(i*x/2,1.971,.342,x-.038,.539,pick([jade,oak,wood]));
          pull(i*.096,1.795,.386);
        });
      }
    }
    const mesh=b.mesh(mat);
    mesh.position.set(cx,0,cz);
    Object.assign(mesh.userData,{part:v,parts,changes,flash:0});
    mesh.onBeforeRender=(_r,_s,_c,_g,m)=>{
      if(m.uniforms?.flash){m.uniforms.flash.value=mesh.userData.flash;m.uniformsNeedUpdate=true;}
    };
    return mesh;
  }
  return {build};
})();
