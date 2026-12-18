"use strict";
// The report and M overlay draw the solver state directly. The overview
// never supplies a second camera to the generation loop.
const RoomMap=(()=>{
  // A shifted door rebuilds its whole panel. Only paint the difference
  // between the two sets of solid intervals, including split/merged runs.
  function changes(change){
    function spans(group){
      const list=[];
      for(const {e} of group)if(e){
        if(e.door)list.push({...e,hi:e.door.lo},{...e,lo:e.door.hi});
        else list.push(e);
      }
      return list;
    }
    function cut(list,other){
      for(const b of other){
        list=list.flatMap(a=>{
          if(a.p!==b.p||a.a!==b.a||a.hi<=b.lo||a.lo>=b.hi)return [a];
          const out=[];
          if(a.lo<b.lo)out.push({...a,hi:b.lo});
          if(a.hi>b.hi)out.push({...a,lo:b.hi});
          return out;
        });
      }
      return list;
    }
    const old=spans(change.gone),fresh=spans(change.born);
    return {removed:cut(old,fresh),added:cut(fresh,old)};
  }
  function wedge(r,g){
    let path=[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]];
    for(const [a,b,c] of g.lines){
      const out=[];
      path.forEach((p,i)=>{
        const q=path[(i+1)%path.length],d=p[0]*a+p[1]*b+c,e=q[0]*a+q[1]*b+c;
        if(d>=0)out.push(p);
        if((d>=0)!==(e>=0))out.push([p[0]+d/(d-e)*(q[0]-p[0]),p[1]+d/(d-e)*(q[1]-p[1])]);
      });
      path=out;
    }
    return path;
  }
  function draw(canvas,state,g,history=[],solids=[],paused=false){
    const ctx=canvas.getContext("2d"),r=state.outer,W=canvas.width,H=canvas.height;
    const scale=Math.min(W/(r[2]-r[0]+2.5),H/(r[3]-r[1]+2.5));
    ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle="#0c1c24";ctx.fillRect(0,0,W,H);
    ctx.translate(W/2,H/2);ctx.scale(scale,scale);
    function line(points,ink,w){
      ctx.beginPath();for(const p of points)ctx.lineTo(...p);
      if(w){ctx.strokeStyle=ink;ctx.lineWidth=w;ctx.stroke();}
      else{ctx.fillStyle=ink;ctx.fill();}
    }
    for(const room of state.rs){
      ctx.fillStyle=Rooms.area(room)>30?"#23393e":"#1b3039";
      ctx.fillRect(room[0],room[1],room[2]-room[0],room[3]-room[1]);
    }
    ctx.fillStyle="#45565b";
    for(const b of solids)ctx.fillRect(b[0],b[1],b[2]-b[0],b[3]-b[1]);
    const field=wedge(r,g);
    line(field,"#398cfa46");line([...field,field[0]],"#7eb6ff",.066);
    ctx.strokeStyle="#bac9c5";ctx.lineWidth=.19;
    ctx.strokeRect(r[0],r[1],r[2]-r[0],r[3]-r[1]);
    function span(e,l,h,ink,width){line([Rooms.point(e.a,e.p,l),Rooms.point(e.a,e.p,h)],ink,width);}
    function wall(e,col,w){
      if(e.door){
        span(e,e.lo,e.door.lo,col,w);span(e,e.door.hi,e.hi,col,w);
      }else span(e,e.lo,e.hi,col,w);
    }
    for(const e of state.walls){
      wall(e,"#d6ded5",.145);
      if(e.door)span(e,e.door.lo,e.door.hi,"#e4ba7e",.038);
    }
    for(const {change,alpha} of history){
      ctx.globalAlpha=alpha;
      const ink=change.ink??=changes(change);
      ctx.lineCap="round";
      for(const e of ink.added)span(e,e.lo,e.hi,"#51e8bc",.38);
      ctx.setLineDash([.21,.36]);
      for(const e of ink.removed)span(e,e.lo,e.hi,"#ff8954",.235);
      ctx.lineCap="butt";
      ctx.setLineDash([]);
    }
    ctx.globalAlpha=1;
    ctx.translate(g.x,g.z);ctx.rotate(-g.yaw);
    ctx.beginPath();ctx.arc(0,0,1.05,0,Math.PI*2);ctx.fillStyle="#b8cff62e";ctx.fill();
    line([[0,-.675],[.41,.39],[0,.216],[-.41,.39]],"#fff9da");
    if(paused){
      ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle="#fff9da";
      for(const k of [.05,.064])ctx.fillRect(k*W,.05*H,.008*W,.044*H);
    }
  }
  return {draw,wedge,changes};
})();
