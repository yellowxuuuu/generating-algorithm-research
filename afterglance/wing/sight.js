"use strict";
// Plane coordinates follow Veil's [x,z,x,z,y,y] order. Preserve height
// all the way to the leaf, even when two parts share exactly one footprint.
const DetailSight=(()=>{
  const {sin,cos,tan,hypot}=Math;
  function lens(g){
    const c=cos(g.yaw),s=sin(g.yaw),h=cos(g.pitch),v=sin(g.pitch);
    const f=[-s*h,-c*h,v],right=[c,-s,0],up=[s*v,c*v,h];
    const k=tan(g.fov*Math.PI/360),planes=[f];
    for(const t of [-1,1]){
      planes.push(f.map((a,i)=>a*k*g.aspect+t*right[i]),f.map((a,i)=>a*k+t*up[i]));
    }
    return planes.map(([x,z,y])=>[x,z,y,hypot(x,z,y),-x*g.x-z*g.z-y*g.y]);
  }
  function visible(b,view){
    const {g,planes}=view;
    const far=hypot(Math.max(Math.abs(b[0]-g.x),Math.abs(b[2]-g.x)),
      Math.max(Math.abs(b[1]-g.z),Math.abs(b[3]-g.z)),Math.max(Math.abs(b[4]-g.y),Math.abs(b[5]-g.y)));
    return planes.every(([x,z,y,n,d])=>x*b[x>0?2:0]+z*b[z>0?3:1]+y*b[y>0?5:4]+d>=-(.014+far*.008)*n);
  }
  function view(g,s,cover){
    const faces=cover?Veil.view(s,g).obstacles.flatMap(v=>v.faces):[];
    return {g,planes:lens(g),faces};
  }
  function test(b,v,depth=0){
    if(!visible(b,v))return 1;
    if(v.faces.some(f=>Veil.behind(v.g,b,f)))return 2;
    if(!v.faces.length||depth===3)return 0;
    const lengths=[b[2]-b[0],b[3]-b[1],b[5]-b[4]];
    const longest=Math.max(...lengths);
    if(longest<.055)return 0;
    const axis=lengths.indexOf(longest),lo=axis===2?4:axis,hi=axis===2?5:axis+2;
    const a=b.slice(),c=b.slice();
    a[hi]=c[lo]=(b[lo]+b[hi])*.5;
    const x=test(a,v,depth+1);if(!x)return 0;
    const y=test(c,v,depth+1);return y?Math.max(x,y):0;
  }
  function allow(boxes,views){
    let why=1;
    for(const v of views)for(const b of boxes){
      // The support stays solid. A cosmetic change never moves collision.
      if(Life.gap(v.g.x,v.g.z,b)<.18)return 0;
      const k=test(b,v);if(!k)return 0;
      why=Math.max(k,why);
    }
    return why;
  }
  return {lens,view,visible,test,allow};
})();
