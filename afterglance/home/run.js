"use strict";
class Household{
  constructor(seed){
    const {s,rng,eye}=Home.start(seed);
    this.seed=seed;this.rng=rng;this.s=s;this.eye=eye;this.locks=new Map();
    this.settings={period:.43,tries:13,local:.65,structure:.47,temperature:1,inhabit:.18,drafts:5,cover:true};
    this.edits=0;this.stats={added:0,forgot:0,occluded:0,outside:0,visible:0,feet:0};
    this.solids=Veil.solids(s);
  }
  blocked(x,z){
    for(const r of this.solids){
      if(x<=r[0]-.25||x>=r[2]+.25||z<=r[1]-.25||z>=r[3]+.25)continue;
      if(Life.gap(x,z,r)<.25)return true;
    }
    return false;
  }
  move(p,dx,dz){
    const n=Math.ceil(Math.hypot(dx,dz)/.08);
    for(let i=0;i<n;i++){
      if(!this.blocked(p.x+dx/n,p.z))p.x+=dx/n;
      if(!this.blocked(p.x,p.z+dz/n))p.z+=dz/n;
    }
  }
  stream(x,z){
    const {next,added,forgot}=Home.roll(this.s,[x,z],this.rng);
    if(next===this.s)return false;
    this.stats.added+=added;this.stats.forgot+=forgot;
    this.s=next;this.solids=Veil.solids(next);return true;
  }
  step(g,previous=g,limit=this.settings.tries){
    const {s,rng,settings:p}=this,focus=[g.x,g.z];
    const views=[Veil.view(s,g)];
    if(previous!==g)views.push(Veil.view(s,previous));
    const near=s.rs.filter(r=>Life.gap(...focus,r)<9.8);
    const local=near.filter(r=>Life.gap(...focus,r)<4.6);
    const here=p.roomBias&&local.find(r=>Life.gap(...focus,r)===0);
    for(let k=0;k<limit;k++){
      const r=here&&rng()<p.roomBias?here:Home.pick(local.length&&rng()<p.local?local:near,rng);
      if(!r)break;
      const m=rng()<p.structure?Home.structure(s,r,rng,focus,p):Home.furniture(s,r,rng,p);
      if(!m)continue;
      const change=Home.diff(s,m.t);
      if(!change.born.length&&!change.gone.length)continue;
      if(change.gone.some(v=>this.locks.has(v)||this.anchors?.has(v)))continue;
      if(!change.gone.concat(change.born).some(v=>Life.gap(...focus,Veil.box(v))<10.5))continue;
      const verdict=Veil.check(change,views);
      if(!p.cover&&verdict==="occluded")continue;
      this.stats[verdict]++;
      if(verdict==="visible"||verdict==="feet")continue;
      this.s=m.t;this.solids=Veil.solids(m.t);this.edits++;
      return {op:m.op,change,verdict,delta:m.delta};
    }
  }
}
