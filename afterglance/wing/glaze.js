"use strict";
function gild(b,v){
  const {drum,ball}=Joinery;
  const gold=0xdfaa64,oak=0x8f4522,dark=0x361f1b;
  const box=(...args)=>b.box(...args);
  if(Array.isArray(v)){
    const w=v[2]-v[0],d=v[3]-v[1];
    for(const sign of [-1,1]){
      box(sign*(w/2-.185),3.19,0,.126,.139,d-.12,dark,2);
      box(0,3.19,sign*(d/2-.185),w-.12,.139,.126,dark,2);
      box(sign*(w/2-.252),3.161,0,.014,.024,d-.12,gold,9);
      box(0,3.161,sign*(d/2-.252),w-.12,.024,.014,gold,9);
    }
    return;
  }
  const L=v.hi-v.lo,d=v.door,m=(v.hi+v.lo)/2;
  b.region=[0,0,0,0];
  const spans=d?[[-L/2,d.lo-m],[d.hi-m,L/2]]:[[-L/2,L/2]];
  for(const [l,h] of spans){
    const count=Math.max(1,Math.round((h-l)/.71)),W=(h-l)/count;
    if(W<.27)continue;
    for(let i=0;i<count;i++){
      const u=l+(i+.5)*W;
      for(const side of [-1,1]){
        for(const t of [-1,1]){
          box(u+t*(W-.094)/2,.343,side*.098,.028,.48,.019,dark,1);
          box(u,.343+t*.233,side*.098,W-.093,.029,.018,dark,2);
          box(u+t*(W-.131)/2,.343,side*.102,.006,.415,.01,gold,9);
          box(u,.343+t*.207,side*.102,W-.13,.007,.01,gold,9);
        }
      }
    }
  }
  if(d){
    const W=d.hi-d.lo,u=(d.lo+d.hi)/2-m;
    for(const side of [-1,1]){
      box(u,2.399,side*.131,W+.229,.017,.01,gold,9);
      for(const t of [-1,1]){
        const x=u+t*(W/2+.055);
        box(x,1.26,side*.127,.009,2.15,.012,gold,9);
        box(x,2.313,side*.125,.136,.082,.026,oak,2);
        box(x,2.319,side*.14,.054,.054,.01,gold,9,Math.PI*.25);
      }
      const n=Math.ceil(W/.411);
      for(let i=0;i<n;i++){
        const x=u+W*((i+.5)/n-.5);
        for(const t of [-1,1])box(x,2.722,side*.081,.021,.311,.022,oak,2,t*.636);
        b.add(ball,x,2.722,side*.098,.051,.051,.025,gold,9);
      }
    }
  }else if(v.sky!=null){
    const textile=v.seed%2?0x285451:0x763825;
    for(const side of [-1,1]){
      for(let j=0;j<7;j++){
        const x=side*(L/2-.041-.044*j);
        b.add(drum,x,1.765,0,.079,1.963,.274+(j%2)*.027,textile,10);
        box(x,.828,0,.044,.039,.302,gold,9);
      }
      box(side*(L/2-.167),1.45,0,.327,.113,.305,gold,9);
    }
  }
}
