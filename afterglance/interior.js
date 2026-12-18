// All wall pieces face +Z. The passage, wall trim and its lighting stay in
// place even when the opening becomes a bookshelf or a new gallery.
const Interior=(()=>{
  const {Batch,glow,pi,tau}=Atelier;
  const {random}=Art;
  const gold=0xe2ae61, brass=0xa87242, edge=0xffdb8a, lit=0xffedbc, walnut=0x492732,
    black=0x101a25, blue=0x174453, mist=0x38707a, green=0x236459;
  const templates=new Map();
  function model(key,build) {
    if(!templates.has(key)){
      const b=new Batch(), root=new THREE.Group();
      build(b,root);
      templates.set(key,b.finish(root));
    }
    return templates.get(key).clone();
  }
  function frame(b,x,y,z,w,h,t,col,d=.035,k=1) {
    for(const s of [-1,1]){
      b.box(x+s*w/2,y,z,t,h+t,d,col,k);
      b.box(x,y+s*h/2,z,w,t,d,col,k);
    }
  }
  function gem(b,x,y,z,r,c=gold,k=1) {
    b.box(x,y,z,r,r,.045,c,k,[0,0,pi/4]);
  }
  function sun(b,x,y,z,r,count=24) {
    for(let i=0;i<count;i++){
      const a=tau*i/count,dx=Math.sin(a),dy=Math.cos(a),d=(i%2?.77:1)*r;
      b.tri([x+r*(dx*.43-dy*.055),y+r*(dy*.43+dx*.055),z],[x+dx*d,y+dy*d,z],
        [x+r*(dx*.43+dy*.055),y+r*(dy*.43-dx*.055),z],i%2?brass:gold,1);
    }
    b.ring(x,y,z+.01,.46*r,.015,gold);
    b.ring(x,y,z+.02,.38*r,.009,gold);
    b.ball(x,y,z,.31*r,gold,1,.31*r,.07);
  }
  function sconce(b,g,x) {
    b.box(x,2.12,.228,.31,1.48,.16,black);
    frame(b,x,2.12,.32,.29,1.42,.022,brass);
    b.rod([x,1.56,.32],[x,1.86,.53],.053,gold);
    b.cylinder(x,1.76,.53,.14,.038,.3,gold,1,8);
    b.cylinder(x,2.23,.53,.135,.135,.77,lit,2,10);
    for(const s of [-1,1]){
      b.cylinder(x,2.23+s*.39,.53,.17,.17,.07,gold,1,10);
      b.cylinder(x,2.23+s*.32,.53,.14,.14,.021,brass,1,10);
      b.ball(x,2.23+s*.5,.53,.055,gold,1,.11);
    }
    for(let i=0;i<6;i++){
      const a=i*pi/3;
      b.cylinder(x+.14*Math.sin(a),2.23,.53+.14*Math.cos(a),.01,.01,.76,brass,1,6);
    }
    b.cylinder(x,2.7,.53,.045,.17,.16,brass,1,10);
    glow(g,x,2.23,.7,2.35,0xff8e30,.46);
    glow(g,x,2.23,.69,.78,0xffab47,.42);
  }
  // Fill the spandrels and the curved underside of a true walkable arch.
  function arch(b,r,y,depth,z,c) {
    const p=(i,d)=>[Math.cos(i*pi/48)*r,y+Math.sin(i*pi/48)*r,d];
    for(let i=0;i<48;i++) {
      const a=p(i,z),v=p(i+1,z),f=p(i,z-depth),g=p(i+1,z-depth);
      const l=[a[0],5.6,z],h=[v[0],5.6,z];
      b.tri(a,v,l,c); b.tri(l,v,h,c);
      b.tri(a,v,g,black); b.tri(a,g,f,black);
    }
  }
  function cornice(b,w,z) {
    for(const [y,h,d,c,k] of [[5.45,.32,.27,black,0],[5.26,.08,.34,brass,1],[5.18,.085,.2,blue,0],
      [5.105,.035,.245,0xffca77,2],[5.03,.09,.15,black,0],[4.96,.018,.13,gold,1]])
      b.box(0,y,z+d/2,w,h,d,c,k);
  }
  function portalFrame() {
    return model('arch',(b,g)=>{
      const r=2.34, y=2.24;
      arch(b,r,y,.16,.08,blue);
      for(const [dr,t,z,c,k] of [[.2,.18,.1,black,0],[.285,.028,.27,brass,1],[.17,.022,.288,gold,1],
        [.075,.061,.235,blue,0],[.025,.022,.255,edge,1],[.4,.012,.1,gold,1]])
        b.ring(0,y,z,r+dr,t,c,k,false,pi);
      for(let i=1;i<32;i++){
        const a=i*pi/32;
        b.box(2.57*Math.cos(a),y+2.57*Math.sin(a),.29,.1,.02,.04,gold,1,[0,0,a]);
      }
      for(const s of [-1,1]){
        const x=3.67*s;
        b.box(x,2.8,0,2.66,5.6,.16,blue);
        b.box(x,.6,.105,2.66,1.2,.08,black);
        for(const [h,w,c] of [[.12,.2,walnut],[.25,.022,gold],[1.11,.11,walnut],[1.19,.028,gold],[4.78,.024,brass]])
          b.box(x,h,.15,2.66,w,.15,c,c===walnut?0:1);
        frame(b,3.93*s,2.99,.102,1.62,3.39,.023,brass);
        frame(b,3.93*s,.69,.17,1.45,.63,.017,brass);
        for(const [w,z,c] of [[.5,.155,black],[.37,.217,mist],[.22,.253,black]]){
          b.box(s*2.59,y/2,z,w,y,.14,c);
        }
        for(let j=-2;j<=2;j++)b.box(s*2.59+j*.063,1.22,.335,.023,1.8,.024,brass,1);
        for(const [h,w,d,t,c] of [[.16,.72,.51,.32,black],[.34,.67,.49,.065,gold],[.46,.58,.44,.16,blue],
          [.57,.56,.43,.036,brass],[2.12,.56,.43,.075,gold],[2.21,.65,.49,.11,black],[2.29,.75,.5,.067,gold]])
          b.box(s*2.6,h,d/2,w,t,d,c,c===gold||c===1);
        b.box(s*2.92,2.84,.126,.385,4.17,.09,black);
        for(const j of [-1,1])b.box(s*2.92+j*.175,2.9,.19,.022,4.08,.044,brass,1);
        for(let i=0;i<3;i++)gem(b,s*2.92,3.18+.32*i,.196,i===1?.13:.066);
        sconce(b,g,s*2.92);
        sun(b,s*2.16,4.24,.118,.34);
        b.shade(s*2.63,.33,1.46,1.35);
      }
      b.box(0,4.73,.25,.45,.43,.24,black);
      gem(b,0,4.72,.394,.285,gold);
      gem(b,0,4.72,.444,.203,blue,0);
      gem(b,0,4.72,.485,.085,lit,2);
      cornice(b,10,.08);
    });
  }
  function room(theme) {
    return model('hall'+theme,(b,g)=>{
      const colors=[0x132c39,0x1f3953,0x492735,0x184239,0x372641];
      const accent=colors[theme];
      b.card(0,0,0,10,10,Art.stone,0,[-pi/2,0,0]);
      for(let i=0;i<4;i++) {
        if(theme>0 && i!==0)continue;
        const a=i*pi/2;
        b.card(3.46*Math.sin(a),.009,3.46*Math.cos(a),1.89,3.08,Art.runner,0,[-pi/2,a,0]);
      }
      b.card(0,.014,0,4.42,4.42,Art.rug,0,[-pi/2,0,0]);
      b.box(0,5.67,0,10,.14,10,accent);
      for(let i=0;i<4;i++){
        const a=i*pi/2;
        for(const [d,w,h,c,k] of [[3.75,.3,.24,black,0],[3.58,.035,.22,brass,1],[3.91,.036,.22,brass,1],
          [3.38,.03,.045,gold,1],[4.31,.038,.05,brass,1]])
          b.box(d*Math.sin(a),5.585-h/2,d*Math.cos(a),9.95,h,w,c,k,[0,a,0]);
        for(const [d,w,c] of [[4.8,.42,black],[4.64,.09,brass],[4.57,.055,gold]]){
          const angle=a+pi/4;
          b.box(d*Math.sin(angle)*Math.SQRT2,2.78,d*Math.cos(angle)*Math.SQRT2,w,5.54,w,c,c===black?0:1);
        }
      }
      for(const [r,t,c] of [[3.26,.033,brass],[3.09,.024,gold],[2.55,.064,black],[2.46,.02,brass],
        [1.72,.03,brass],[1.48,.11,black],[1.35,.04,gold],[.38,.04,gold]])
        b.ring(0,5.55,0,r,t,c,c===black?0:1,true);
      for(let i=0;i<40;i++){
        const a=tau*i/40,dx=Math.sin(a),dz=Math.cos(a);
        b.box(2.19*dx,5.565,2.19*dz,.03,.042,i%2?1.37:1.96,brass,1,[0,a,0]);
        b.ball(dx*2.83,5.525,dz*2.83,.037,lit,2);
      }
      // The west wing has an altar in the ceiling instead.
      if(theme===4)return;
      // A suspended orrery of brass rings and milk glass.
      for(const [y,r,t,c,k] of [[4.41,1.26,.044,gold,1],[4.3,1.26,.028,lit,2],[4.23,1.26,.038,brass,1],
        [4.08,.87,.036,gold,1],[4.02,.87,.015,lit,2],[3.97,.87,.029,brass,1],[3.8,.46,.021,gold,1]])
        b.ring(0,y,0,r,t,c,k,true);
      for(let i=0;i<16;i++){
        const a=tau*i/16,x=Math.sin(a),z=Math.cos(a);
        if(i%4===0)b.rod([x*.32,5.56,z*.32],[x*1.26,4.4,z*1.26],.017,gold);
        b.rod([x*1.26,4.41,z*1.26],[x*.46,3.8,z*.46],.012,brass);
        b.cylinder(x*1.26,4.31,z*1.26,.046,.046,.27,brass,1,8);
        if(i%2===0){
          b.ball(x*1.26,4.54,z*1.26,.1,lit,2,.147);
          glow(g,x*1.26,4.54,z*1.26,1.22,0xffb04c,.46);
        }
      }
      b.cylinder(0,4.83,0,.028,.028,1.46,gold,1);
      b.ball(0,4.08,0,.36,0xffdf9a,2);
      b.ball(0,3.72,0,.092,gold,1,.17);
      glow(g,0,4.01,0,3.88,0xffb13f,.58);
    });
  }
  function picture(b,x,y,z,w,h,id) {
    b.box(x,y,z,w+.21,h+.21,.088,black);
    frame(b,x,y,z+.049,w+.18,h+.18,.035,gold,.07);
    frame(b,x,y,z+.086,w+.084,h+.084,.058,brass,.08);
    frame(b,x,y,z+.122,w+.015,h+.015,.022,edge);
    b.card(x,y,z+.105,w,h,Art.views[id]);
    for(const s of [-1,1])for(const t of [-1,1])gem(b,x+s*(w*.5+.065),y+t*(h*.5+.065),z+.14,.068,gold);
  }
  function shelf(b,x,y,z,w,h,rows) {
    b.box(x,y+h*.5,z,w,h,.135,0x1d1822);
    for(const s of [-1,1]){
      b.box(x+s*w*.5,y+h*.5,z+.16,.14,h,.48,walnut);
      b.box(x+s*w*.5,y+h*.5,z+.41,.059,h,.03,brass,1);
    }
    const bindings=[0x9a4434,0x572936,0x286270,0xb68149,0x314256,0x9c6844,0x54776d,0x703042,0x34364c];
    const step=h/rows;
    for(let j=0;j<=rows;j++){
      const y0=y+j*step;
      b.box(x,y0,z+.17,w+.24,.083,.51,walnut);
      b.box(x,y0,z+.437,w+.22,.021,.029,brass,1);
      if(j===rows)break;
      let a=.09;
      while(a<w-.16){
        const t=Math.min(.075+random()*.115,w-a-.082), bh=step*(.48+.36*random()), u=x-w/2+a+t*.5;
        const col=bindings[Math.floor(random()*bindings.length)],d=z+.2+random()*.065;
        b.box(u,y0+bh*.5+.043,d,t,bh,.26,col);
        if(random()>.37) {
          for(const off of [.24,.88])b.box(u,y0+.042+bh*off,d+.133,t*.87,.014,.008,brass,1);
        }
        a+=t+.009;
      }
    }
    b.box(x,y+h+.1,z+.19,w+.26,.13,.55,black);
    b.box(x,y+h+.18,z+.2,w+.32,.04,.57,gold,1);
  }
  function vase(b,x,y,z,r,c) {
    const layers=[[.6,0],[.56,.26],[1,1.4],[.95,1.9],[.45,2.35],[.46,2.65],[.56,2.73]];
    for(let i=1;i<layers.length;i++){
      const [a,h]=layers[i-1],[d,l]=layers[i];
      b.cylinder(x,y+(h+l)*r/2,z,r*d,r*a,(l-h)*r,i===6?gold:c,i===6?1:0,18);
    }
    b.ring(x,y+1.49*r,z,r,.055*r,gold,1,true);
    b.ring(x,y+.13*r,z,.6*r,.056*r,gold,1,true);
  }
  function palm(b,x,y,z,scale) {
    const colors=[0x31826b,0x1d785d,0x619454,0x286b5c,0x4a9b69,0x699858];
    vase(b,x,y,z,scale*.3,blue);
    for(let i=0;i<24;i++){
      const a=i*2.4,dx=Math.sin(a),dz=Math.cos(a),col=colors[i%colors.length];
      const spread=scale*(.35+random()*.56),height=scale*(1.05+random()*.99-spread*.45);
      function leaf(t,w){
        const d=spread*(.32*t+.68*t*t);
        const s=.134*scale*Math.sin(t*pi)*w;
        return [x+d*dx+dz*s,y+scale*.68+height*(t*1.7-t*t*.98)-Math.abs(s)*.47,z+d*dz-dx*s];
      }
      for(let j=0;j<8;j++)for(const s of [-1,1]){
        const f=j/8,t=(j+1)/8;
        const color=s===1?col:col-0x10100a;
        b.tri(leaf(f,0),leaf(t,0),leaf(f,s),color);
        b.tri(leaf(t,0),leaf(t,s),leaf(f,s),color);
      }
    }
    b.shade(x,z,scale*1.6,scale*1.43);
  }
  function consoleTable(b,x,z,w) {
    for(const s of [-1,1])for(const t of [-1,1]){
      const u=x+(w/2-.14)*s, v=z+t*.22;
      b.cylinder(u,.43,v,.069,.038,.86,walnut,0,8);
      b.cylinder(u,.094,v,.049,.04,.17,brass,1,8);
    }
    b.box(x,.78,z,w-.12,.24,.51,walnut);
    b.box(x,.91,z,w,.046,.63,gold,1);
    b.box(x,.964,z,w+.045,.074,.65,black);
    for(const s of [-1,1]){
      frame(b,x+s*w*.23,.78,z+.268,w*.41,.17,.012,brass);
      b.ball(x+s*w*.23,.78,z+.315,.033,gold,1);
    }
    b.shade(x,z,w*1.57,1.78);
  }
  function furniture(id) {
    return model('alcove'+id,b=>{
      switch(id){
        case 0:
          picture(b,0,3.02,.18,1.13,1.78,1);
          palm(b,0,0,.74,1.01);
          break;
        case 1:
          shelf(b,0,.25,.2,1.41,3.64,7);
          b.shade(0,.53,2.26,1.47);
          break;
        case 2:
          picture(b,0,2.78,.18,1.21,1.67,2);
          consoleTable(b,0,.58,1.42);
          vase(b,-.34,1.0,.55,.21,0x338892);
          vase(b,.19,1.0,.56,.128,gold);
          break;
        case 3:
          sun(b,0,3.4,.18,.69);
          palm(b,0,0,.78,1.21);
          break;
        case 4:
          picture(b,0,2.68,.18,1.23,2.06,3);
          b.shade(0,.66,2.48,1.8);
          for(const s of [-1,1])for(const t of [-1,1])b.cylinder(.51*s,.19,.78+t*.27,.059,.038,.38,brass,1,8);
          b.box(0,.36,.78,1.26,.21,.78,walnut);
          b.box(0,.475,.78,1.28,.038,.8,gold,1);
          b.box(0,.56,.78,1.29,.155,.8,0xac3749);
          for(const s of [-1,1])b.cylinder(s*.56,.76,.78,.14,.14,.78,0x862538,0,16,[pi/2,0,0]);
          break;
      }
    });
  }
  // Thin wall hangings on one face of each corner leave the adjacent
  // wall free for the full depth of the seats, bookcases and plants.
  function hanging(id) {
    return model('hanging'+id,b=>{
      if(id===0) {
        picture(b,0,2.96,.158,1.14,1.89,0);
        return;
      }
      if(id===1) {
        frame(b,0,2.96,.162,1.16,2.96,.014,brass);
        for(let i=-2;i<=2;i++){
          const y=2.98+i*.552;
          if(!i)sun(b,0,y,.17,.449);
          else {
            b.ring(0,y,.162,.162,.014,gold);
            b.ball(0,y,.162,.131,gold,1,.131,.032);
            b.ball(i*.047,y,.178,.136,blue,0,.136,.032);
          }
        }
        return;
      }
      const h=3.29;
      b.rod([0,1.94,.18],[0,3,.18],.025,brass);
      b.ball(0,1.95,.18,.182,gold,1,.182,.06);
      b.ring(0,1.95,.18,.226,.016,brass);
      b.ball(0,h,.16,.64,black,0,.64,.069);
      b.ring(0,h,.22,.633,.037,brass);
      b.ring(0,h,.236,.57,.016,gold);
      for(let j=0;j<48;j++){
        const angle=j*tau/48;
        b.box(.51*Math.sin(angle),h+.51*Math.cos(angle),.233,.021,j%4?.04:.099,.025,gold,1,[0,0,-angle]);
      }
      b.rod([0,h,.24],[.31,h+.32,.24],.016,gold);
      b.rod([0,h,.25],[-.28,h+.17,.25],.023,gold);
      b.ball(0,h,.25,.058,brass,1);
    });
  }
  function closed(id) {
    return model('gate'+id,b=>{
      b.box(0,2.32,-.045,4.72,4.64,.19,id===1?walnut:0x224958);
      b.box(0,.14,.14,4.65,.28,.22,black);
      b.box(0,.29,.14,4.65,.037,.255,brass,1);
      if(id===1){
        for(const s of [-1,1])shelf(b,s*1.045,.32,.09,2.05,2.95,6);
        sun(b,0,3.97,.13,.448);
      }else{
        picture(b,0,2.49,.11,2.96,2.04,id===2?1:3);
        consoleTable(b,0,.56,2.64);
        vase(b,-.83,1,.55,.191,green);
        vase(b,-.47,1,.55,.105,gold);
        for(let i=0;i<3;i++)b.box(.78,1.052+i*.108,.55,.49,.098,.35,[walnut,brass,green][i],0,[0,i*.11,0]);
        for(const s of [-1,1]){
          b.box(s*1.96,1.83,.12,.067,3.55,.099,brass,1);
          gem(b,s*1.96,1.83,.203,.19,gold);
        }
        sun(b,0,4.08,.15,.35);
      }
    });
  }

  // Each outer wall has a stable shell with a replaceable centre.
  function wall(theme){
    return model('wall'+theme,(b,g)=>{
      const color=[blue,0x1d405b,0x65293b,0x16423d,0x422847][theme];
      b.box(0,2.8,0,10,5.6,.16,color);
      b.box(0,.59,.095,10,1.18,.09,black);
      b.box(0,.108,.15,10,.216,.22,walnut);
      for(const y of [.24,1.15,1.23,4.77])b.box(0,y,.153,10,.032,.16,gold,1);
      for(const s of [-1,1]){
        frame(b,s*3.88,2.975,.13,1.54,3.19,.033,brass);
        for(const u of [2.6,3.16,4.76])b.box(s*u,2.58,.144,.073,4.74,.116,brass,1);
        sconce(b,g,2.92*s);
      }
      cornice(b,10,.08);
    });
  }
  function feature(id) {
    return model('view'+id,(b,g)=>{
      if(id<4){
        b.card(0,2.59,.226,4.96,4.71,Art.views[id]);
        // Mask the top outside the fanlight with dark triangular panels.
        for(let i=0;i<48;i++){
          const at=j=>[2.47*Math.cos(j*pi/48),2.45+2.47*Math.sin(j*pi/48),.245];
          const a=at(i),v=at(i+1),l=[a[0],4.99,.245],r=[v[0],4.99,.245];
          b.tri(a,v,l,black); b.tri(l,r,v,black);
        }
        for(const s of [-1,1]){
          b.box(s*2.47,1.32,.27,.15,2.35,.17,black);
          b.box(s*2.41,1.32,.346,.042,2.35,.04,gold,1);
          for(const u of [.96,1.04,1.86]){
            const h=2.45+Math.sqrt(2.47**2-u*u);
            b.box(s*u,(h+.28)/2,.293,.042,h-.28,.072,black);
            b.box(s*u,(h+.28)/2,.337,.012,h-.28,.012,brass,1);
          }
        }
        b.ring(0,2.45,.28,2.47,.084,black,0,false,pi);
        b.ring(0,2.45,.344,2.42,.025,gold,1,false,pi);
        b.ring(0,2.45,.28,2.21,.027,black,0,false,pi);
        b.box(0,1.33,.31,4.9,.049,.08,black);
        b.box(0,.23,.34,5.25,.25,.4,black);
        b.box(0,.373,.34,5.36,.04,.46,gold,1);
        glow(g,0,3,.45,4.4,[0x76dcff,0xffaf66,0x58ffcb,0xff91cb][id],.24);
      }else if(id===4){
        for(let i=-1;i<=1;i++)shelf(b,i*1.58,.33,.19,1.55,3.9,7);
        b.shade(0,.59,7.24,1.48);
      }else{
        picture(b,0,2.96,.17,3.32,2.68,id-5);
        consoleTable(b,0,.58,3.47);
        for(const s of [-1,1])vase(b,s*1.21,1,.57,.218,green);
        sun(b,0,1.33,.64,.247);
      }
    });
  }
  function dais() {
    return model('pedestal',b=>{
      b.shade(0,0,3.42,3.42);
      b.shade(0,0,2.44,2.44,.024);
      for(const [y,r,d,h,c,k] of [
        [.072,.87,.93,.129,black,0],[.153,.862,.885,.038,gold,1],[.197,.747,.817,.054,blue,0],
        [.238,.699,.727,.036,brass,1],[.295,.445,.61,.09,black,0],[.53,.45,.45,.44,blue,0],
        [.755,.515,.456,.044,gold,1],[.822,.704,.514,.108,black,0],[.894,.733,.733,.045,gold,1],
        [.946,.707,.733,.068,blue,0],[.994,.72,.714,.041,brass,1],[1.02,.66,.66,.026,black,0]])
        b.cylinder(0,y,0,r,d,h,c,k,16);
      for(let i=0;i<16;i++){
        const a=i*pi/8,x=Math.sin(a),z=Math.cos(a);
        b.cylinder(x*.45,.54,z*.45,.022,.022,.366,brass,1,8);
        b.box(x*.703,.947,z*.703,.047,.047,.037,edge,1,[0,a,pi/4]);
      }
      for(const r of [.26,.51,.59])b.ring(0,1.04,0,r,.011,gold,1,true);
      b.cylinder(0,1.04,0,.21,.23,.025,gold,1,12);
    });
  }
  function exhibit(id) {
    return model('exhibit'+id,b=>{
      if(id===0)return;
      if(id===1) {
        // A brass armillary with three ecliptics tilted in different planes.
        b.cylinder(0,1.2,0,.086,.178,.32,brass,1);
        b.ring(0,1.17,0,.14,.018,gold,1,true);
        b.rod([-.19,1.36,0],[.29,2.89,0],.027,gold);
        b.ball(.29,2.89,0,.065,gold,1);
        b.ball(0,2.03,0,.349,blue,1);
        b.ring(0,2.03,0,.352,.012,gold,1,true);
        b.ring(0,2.03,0,.76,.031,gold);
        b.ring(0,2.03,0,.687,.014,brass);
        for(let i=0;i<3;i++){
          const a=(i-1)*.73, r=.719-.063*i;
          const at=t=>[r*Math.cos(t)*Math.cos(a),2.03+r*Math.cos(t)*Math.sin(a),r*Math.sin(t)];
          for(let j=0;j<48;j++)b.rod(at(tau*j/48),at(tau*(j+1)/48),.016,gold);
          b.ball(...at(i*1.98+.65),.078,gold,1);
        }
      }else if(id===2) {
        // A specimen of translucent-looking, faceted green stone.
        const stone=[0x36b6a1,0x227d81,0x439799,0x235061,0x78dbb9,0x58bd9d];
        for(let j=0;j<9;j++){
          const a=j*2.4,dx=Math.sin(a),dz=Math.cos(a);
          const h=j===0?1.86:.81+.37*Math.cos(j*4),r=j===0?.25:.146;
          const root=j===0?0:.25,lean=j===0?0:.293;
          const at=(k,y)=>[dx*(root+lean*y)+r*Math.sin(k*pi/3),1.058+h*y,dz*(root+lean*y)+r*Math.cos(k*pi/3)];
          for(let k=0;k<6;k++){
            const l=at(k,0),m=at(k+1,0),p=at(k,.75),q=at(k+1,.75);
            b.tri(l,m,p,stone[k]);b.tri(p,m,q,stone[k]);
            b.tri(p,q,[dx*(root+lean),1.058+h,dz*(root+lean)],stone[(k+4)%6],1);
          }
        }
      }else{
        for(let k=0;k<3;k++){
          const x=k===0?0:k===1?-.32:.32, z=k===0?-.14:.17;
          const colors=[0x994938,green,0x975e3c,blue,0x6b293d];
          for(let j=0;j<[9,4,6][k];j++) {
            const rot=[0,Math.cos(j*3.8+k)*.45,0];
            const y=1.112+j*.123;
            b.box(x,y,z,.461,.099,.316,0xc4a16d,0,rot);
            for(const s of [-1,1])b.box(x,y+s*.052,z,.48,.019,.33,colors[(k+j)%5],0,rot);
          }
        }
        vase(b,0,2.218,-.14,.183,mist);
      }
    });
  }
  // Fold lines are actual triangle edges. The nose points along local -Z.
  function crane(){
    return model('crane',b=>{
      const breast=[0,.077,-.21],tip=[0,.39,.79],back=[0,.19,.05],keel=[0,-.2,.09];
      for(const s of [-1,1]){
        const shoulder=[s*.153,.023,-.15],tail=[s*.118,-.005,.25];
        b.tri(keel,shoulder,tail,0xff9835,2);
        b.tri(shoulder,breast,keel,0xf56b21,2);
        b.tri(back,shoulder,tail,0xffd578,2);
        b.tri(back,breast,shoulder,lit,2);
        b.tri(tip,tail,back,0xfff3b7,2);
        b.tri(tip,tail,keel,0xffb341,2);
        const wing=[s*.93,.54,.24],fold=[s*.54,.158,.134];
        b.tri(wing,shoulder,fold,0xfff5c3,2);
        b.tri(wing,fold,tail,0xffdf76,2);
        b.tri(shoulder,fold,tail,0xffb635,2);
        const head=[0,.553,-.506],nape=[s*.055,.453,-.406],beak=[0,.392,-.734];
        b.tri(shoulder,breast,nape,0xffcd45,2);
        b.tri(nape,breast,head,0xffffde,2);
        b.tri(keel,shoulder,nape,0xffaf30,2);
        b.tri(head,nape,beak,0xffed8a,2);
      }
    });
  }
  return {room,portalFrame,wall,feature,furniture,hanging,dais,exhibit,closed,crane};
})();

