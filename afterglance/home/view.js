"use strict";
const HomeView=(()=>{
  // Horizontal rays describe what lies at eye level. Generation uses the
  // 3D certificates in veil.js; this fan is just a diagnostic slice.
  function fan(s,g){
    const rects=[];
    for(const v of Home.all(s))for(const r of Veil.cores(v))
      if(g.y>r[4]&&g.y<r[5]&&Life.gap(g.x,g.z,r)<Home.FAR)rects.push(r);
    const half=Math.atan(g.aspect*Math.tan(g.fov*Math.PI/360)/Math.max(.13,Math.cos(g.pitch)));
    const points=[[g.x,g.z]];
    for(let i=0;i<=128;i++){
      const a=g.yaw+half*(1-i/64),dx=-Math.sin(a)||1e-10,dz=-Math.cos(a)||1e-10;
      let dist=Home.FAR;
      for(const r of rects){
        const x0=(r[dx>0?0:2]-g.x)/dx,x1=(r[dx>0?2:0]-g.x)/dx,
          z0=(r[dz>0?1:3]-g.z)/dz,z1=(r[dz>0?3:1]-g.z)/dz;
        const t=Math.max(0,x0,z0);
        if(t<=Math.min(x1,z1))dist=Math.min(dist,t);
      }
      points.push([g.x+dx*dist,g.z+dz*dist]);
    }
    return points;
  }
  function map(canvas,s,g,history=[],paused=false){
    const c=canvas.getContext("2d"),W=canvas.width,H=canvas.height,scale=W/25;
    c.setTransform(1,0,0,1,0,0);c.fillStyle="#10212b";c.fillRect(0,0,W,H);
    c.translate(W/2,H/2);c.scale(scale,scale);c.translate(-g.x,-g.z);
    function fill(r,color){
      c.fillStyle=color;c.fillRect(r[0],r[1],r[2]-r[0],r[3]-r[1]);
    }
    for(const {list} of s.life.values())for(const o of list)fill(o.box,"#465759");
    c.fillStyle="#447ff189";c.beginPath();
    for(const p of fan(s,g))c.lineTo(...p);
    c.closePath();c.fill();c.strokeStyle="#96ccff";c.lineWidth=.042;c.stroke();
    for(const e of s.walls)for(const b of Veil.wallCores(e))fill(b,e.sky==null?"#ecdfc7":"#56b3d3");
    for(const h of history){
      c.globalAlpha=h.alpha;
      for(const group of ["gone","born"]){
        for(const v of h.change[group]){
          const b=Veil.box(v);
          c.strokeStyle=group==="gone"?"#ff8e50":"#47ffbe";
          c.setLineDash(group==="gone"?[.21,.1]:[]);
          c.lineWidth=.102;c.strokeRect(b[0],b[1],b[2]-b[0],b[3]-b[1]);
        }
      }
    }
    c.setLineDash([]);c.globalAlpha=1;
    c.translate(g.x,g.z);c.rotate(-g.yaw);c.fillStyle="#fff4cc";c.beginPath();
    c.moveTo(0,-.56);c.lineTo(.36,.31);c.lineTo(0,.19);c.lineTo(-.36,.31);c.fill();
    if(paused){
      c.setTransform(1,0,0,1,0,0);for(const x of [.045,.06])c.fillRect(x*W,.038*H,.008*W,.034*H);
    }
  }
  return {map,fan};
})();
