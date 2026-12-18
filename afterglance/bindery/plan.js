// Construction in metres. A drafting frame can be placed on either side
// of any directed line. All dimensions below are continuous except storeys,
// the number of treads, and the count of shelves, rails and lights.
const Plan=(()=>{
  const finish={wood:1,panel:2,plaster:3,book:4,glass:5,brass:6,light:7,floor:8,
    rug:9,ceiling:10,paint:11,seat:12,stone:13,cut:14,ink:15};
  const M=finish,Y=3.15,H=6.96;
  function shell(){
    const boxes=[];
    const wall=(x,y,z,w,h,l,kind)=>boxes.push({x,y,z,w,h,l,c:1,s:0,kind,style:.1});
    wall(0,-.13,0,30,.26,32,M.floor);
    wall(0,H+.1,0,30,.2,32,M.ceiling);
    for(const d of [-1,1]){
      wall(d*14.9,H/2,0,.24,H,32,M.panel);
      wall(0,H/2,d*15.9,30,H,.24,M.panel);
    }
    return boxes;
  }

  function edition(seed,start,eye={x:0,z:0},clearance=true){
    const random=Strata.random(seed),r=(a,b)=>a+(b-a)*random();
    const either=()=>random()<.5?-1:1,boxes=[];
    const theta=start?r(-.14,.14):r(-Math.PI,Math.PI);
    const cos=Math.cos(theta),sin=Math.sin(theta);
    const cx=start?0:Math.max(-7,Math.min(7,eye.x+r(-1.7,1.7)));
    const cz=start?0:Math.max(-8,Math.min(8,eye.z+r(-1.9,1.9)));
    const tint=random();
    // The normal to a wall is local +z. Along-wall trim, jambs and
    // shelves all inherit the plane rather than occupying a room slot.
    function frame(x,z,turn=0){
      const t=theta+turn,c=Math.cos(t),s=Math.sin(t);
      const ox=cx+x*cos-z*sin,oz=cz+x*sin+z*cos;
      return (u,y,v,w,h,l,kind,style=tint)=>{
        if(w<=.001||l<=.001||h<=.001)return;
        const X=ox+c*u-s*v,Z=oz+s*u+c*v;
        if(Math.abs(X)>15.1+.5*(Math.abs(c)*w+Math.abs(s)*l)||
          Math.abs(Z)>16.1+.5*(Math.abs(s)*w+Math.abs(c)*l))return;
        boxes.push({x:X,y:y+h*.5,z:Z,w,h,l,c,s,kind,style});
      };
    }
    const put=frame(0,0);
    function lantern(x,z,base,top,scale){
      const q=frame(x,z),b=base+.18;
      q(0,b+.36,0,.028,top-b-.36,.028,M.brass);
      q(0,b,0,.38*scale,.43,.38*scale,M.light);
      for(const y of [b-.024,b+.41])q(0,y,0,.44*scale,.04,.44*scale,M.ink);
      q(0,b+.46,0,.22*scale,.06,.22*scale,M.brass);
      q(0,b-.054,0,.21*scale,.028,.21*scale,M.brass);
    }
    function bookcase(q,x,y,width,height,side,flavor){
      const d=side;
      q(x,y,d*.19,width,height,.32,M.wood,flavor);
      q(x,y+.14,d*.349,width-.094,height-.22,.022,M.book,flavor);
      const n=Math.max(2,Math.floor((height-.12)/.342));
      for(let k=0;k<=n;k++){
        const v=y+.11+k*(height-.17)/n;
        q(x,v,d*.366,width+.008,.034,.072,M.wood,flavor);
      }
      const panels=Math.max(1,Math.round(width/1.12));
      for(let k=0;k<=panels;k++)q(x+width*(k/panels-.5),y,d*.368,.052,height+.03,.096,M.panel,flavor);
      q(x,y+height,d*.21,width+.07,.058,.435,M.wood);
    }
    function glazing(q,x,y,width,height,d){
      q(x,y,d*.142,width,height,.046,M.glass);
      for(const side of [-1,1])q(x+side*width*.5,y-.07,d*.156,.11,height+.18,.16,M.panel);
      for(const top of [0,height])q(x,y+top-.04,d*.16,width,.09,.2,M.wood);
      q(x,y-.094,d*.21,width+.32,.062,.39,M.stone);
      const n=Math.max(2,Math.round(width/1.1));
      for(let i=1;i<n;i++)q(x-width*.5+width*i/n,y,d*.184,.048,height,.066,M.ink);
      q(x,y+height*.74,d*.19,width,.046,.074,M.brass);
    }
    function partition(q,a,b,y,h,style,side=1){
      if(b<a+.14)return;
      const width=b-a,x=(a+b)/2;
      q(x,y,0,width,h,.21,style===1?M.panel:style===2?M.paint:M.plaster);
      q(x,y+.015,0,width,.162,.272,M.wood);
      q(x,y+h-.17,0,width,.164,.33,M.wood);
      if(width<1)return;
      if(style===1||style===3){
        const high=Math.min(2.87,h-.24);
        bookcase(q,x,y+.022,width-.14,high,side,random());
        if(h>5.5)bookcase(q,x,Y+.055,width-.14,h-Y-.34,side,random());
      }else if(style===4){
        glazing(q,x,y+.68,width-.27,h-.98,side);
      }else{
        q(x,y+.18,0,width,.87,.247,M.panel);
        q(x,y+1.045,0,width,.06,.299,M.brass);
      }
    }
    // One or more thresholds cut a run of wall. Independent, asymmetric
    // openings can have a transom, a lintel alone or full-height void.
    function threshold(q,x,y,w,h,lintel=true){
      const clear=Math.min(h-.02,r(2.32,2.88));
      for(const d of [-1,1]){
        q(x+d*(w*.5+.072),y,0,.16,h,.37,M.wood);
        q(x+d*(w*.5-.024),y,0,.038,clear,.32,M.brass);
        q(x+d*(w*.5+.07),y,0,.212,.24,.433,M.panel);
      }
      if(lintel&&h>clear){
        q(x,y+clear,0,w+.38,.155,.405,M.wood);
        q(x,y+clear+.155,0,w,h-clear-.155,.139,random()<.43?M.glass:M.paint);
        q(x,y+clear+.026,0,w+.42,.025,.42,M.brass);
      }
    }
    function divide(q,lo,hi,h,doors,side,fixed){
      let end=lo;
      const panel=(a,b)=>partition(q,a,b,0,h,fixed??Math.floor(random()*5),side);
      for(const [x,w] of doors){
        if(x-w/2<end||x+w/2>hi)continue;
        panel(end,x-w/2);
        threshold(q,x,0,w,h,random()<.84);
        end=x+w/2;
      }
      panel(end,hi);
    }
    function rail(q,lo,hi,y,v){
      const w=hi-lo;
      if(w<.23)return;
      q((lo+hi)/2,y+.95,v,w,.079,.119,M.wood);
      q((lo+hi)/2,y+.132,v,w,.042,.05,M.brass);
      const count=Math.ceil(w/.33);
      for(let j=0;j<=count;j++)q(lo+j*w/count,y,v,.037,.96,.037,j%4===0?M.panel:M.brass);
    }
    function reading(q,w){
      q(0,.748,0,w,.076,1.02,M.wood);
      q(0,.72,0,w-.05,.03,1.01,M.brass);
      for(const d of [-1,1]){
        q(d*(w*.5-.18),0,0,.128,.721,.87,M.panel);
        q(0,.375,d*.88,w-.28,.12,.38,M.seat);
        for(const j of [-1,1])q(j*(w*.5-.38),0,d*.88,.115,.38,.32,M.wood);
        const x=d*w*.22;
        q(x,.825,0,.16,.036,.16,M.brass);
        q(x,.85,0,.032,.36,.032,M.brass);
        q(x,1.18,0,.38,.136,.176,M.seat);
        q(x,1.152,0,.332,.03,.147,M.light);
        let y=.825;
        for(let i=0;i<3;i++){
          const h=r(.028,.061);
          q(x+r(-.17,.1),y,d*.296,r(.22,.33),h,.196,M.book,random());y+=h+.001;
        }
      }
    }

    // Grow a stair, its landing and a high gallery from one shared datum.
    // The shelf runs and cross partitions below use independent breaks.
    const d=either(), stairX=d*r(1.5,2.19), stairW=r(1.55,2.2);
    const head=start?r(-2.3,-1.55):r(-3.2,4.7);
    const steps=18,tread=r(.31,.37),landing=head-tread*steps;
    const far=landing-r(2.25,3.86),rear=r(7,12);
    const edge=Math.abs(stairX)+stairW*.5+.43,opposite=r(3,5.6);
    const left=d<0?-edge:-opposite,right=d>0?edge:opposite;
    const inner=stairX-d*stairW*.5;
    const high=start||random()<.72;
    if(high){
      for(let k=0;k<steps;k++){
        const y=Y*(k+1)/steps,z=head-(k+.5)*tread;
        put(stairX,0,z,stairW,y-.037,tread+.001,M.panel);
        put(stairX,y-.037,z+.009,stairW+.024,.037,tread+.018,M.wood);
        put(stairX,y-.016,z+tread*.5+.015,stairW+.03,.016,.011,M.brass);
        if(k%2===0)put(inner,y,z,.047,.98,.048,M.brass);
        put(inner,y+.89,z,.093,.114,tread+.002,M.wood);
        if(k%2===1)put(inner,y+.792,z+tread*.5,.093,.176,.093,M.wood);
      }
      const x1=left-r(1.4,3.4),x2=right+r(1.4,3.4);
      put((x1+x2)/2,Y-.233,(far+landing)/2,x2-x1,.233,landing-far,M.wood);
      put((x1+x2)/2,Y-.317,landing-.06,x2-x1,.086,.222,M.brass);
      rail(put,x1,stairX-stairW*.5,Y,landing-.076);
      rail(put,stairX+stairW*.5,x2,Y,landing-.076);
      const sign=either(),border=sign<0?left:right,proposal=r(3.5,9.2);
      // The lip is 2 cm past the nominal edge. Keep the bridge over the
      // first four treads, leaving room for the body and a forward probe.
      const run=clearance?Math.max(proposal,steps*tread-1.17):proposal;
      const width=r(1.8,3.05);
      put(border+sign*width*.5,Y-.228,landing+run/2,width,.228,run,M.wood);
      rail(frame(border,landing+run/2,Math.PI/2),-run/2,run/2,Y,0);
      if(random()<.6){
        put((left+right)/2,Y-.23,run+landing+.9,right-left+1.5,.23,1.84,M.wood);
        for(const v of [.08,1.74])rail(put,left,right,Y,landing+run+v);
      }
      // The back wall carries a second-storey book run above open bays.
      partition(frame(0,far),left-.5,right+.5,Y,H-Y,random()<.72?1:4);
    }
    // Vary both the envelope and the height of transverse openings.
    const gateX=r(-.45,.45),gateW=r(1.66,2.76);
    divide(frame(0,far),left-1.6,right+1.6,high?Y-.238:H,[[gateX,gateW]],1,2);
    const stained=start||random()<.5;
    for(const side of [-1,1]){
      const x=side<0?left:right,q=frame(x,0,Math.PI/2);
      const end=r(4.9,9.6),limit=high?Y-.24:r(3.15,H);
      const z1=r(-1.5,1.8),z2=r(3.4,end);
      divide(q,far,end,limit,[[z1,r(1.5,2.53)],[z2,r(1.3,2.15)]],side,
        side===d?1:stained?4:undefined);
      if(high){
        const h=H-Y;
        if(side!==d||random()<.53)partition(q,far,head-1,Y,h,side===d?4:1,side);
        if(stained)partition(q,head+.3,end,Y,h,side===d?1:4,side);
      }
      for(const z of [far,head+.09,end]){
        put(x,0,z,.29,H,.31,M.wood);
        for(const y of [.09,2.81,3.08,H-.4])put(x,y,z,.38,.103,.393,M.brass);
      }
      const width=r(3,5.6),sideX=x+side*width*.5;
      // Lateral reading rooms grow to varying depths from the passages.
      put(sideX,3.36,(rear+far)/2,width,.172,rear-far,M.ceiling);
      const other=frame(x+side*width,0,Math.PI/2);
      divide(other,far-2,rear+1,3.39,[[z1+r(-2.9,2.9),r(1.5,2.6)],[z2+1.4,r(1.5,2.1)]],side);
      if(width>3.8)reading(frame(sideX,z1+r(-2.9,1.5),Math.PI/2),r(1.6,3.3));
      for(let z=far+r(2,3);z<rear;z+=r(3.8,6.5)){
        if(Math.abs(z-z1)<1.8)continue;
        const ax=x+width*side;
        const dist=r(1.7,width-.66);
        partition(frame(ax,z),Math.min(0,-dist*side),Math.max(0,-dist*side),0,3.36,
          random()<.65?1:2,either());
        lantern(sideX,z+1.2,2.21,3.38,.73);
      }
    }
    // Transverse axes can skew independently. Thresholds, stacks and desks
    // are dimensioned from the usable lengths between their intersections.
    const pitch=r(3.1,5.85),first=r(2.25,5.3),skew=r(-.31,.31);
    for(let z=first;z<rear+5;z+=pitch){
      const q=frame(0,z,skew);
      const cut=r(left*.66,right*.66),opening=r(1.36,3.12);
      divide(q,left-.4,right+.4,random()<.58?H:3.23,[[cut,opening]],-1);
      if(z+pitch<rear&&pitch>4.5)reading(frame(cut,z+pitch*.5,skew),r(1.55,2.65));
      lantern(cut,z-1.39,2.4,H,.92);
    }
    const length=rear-far;
    const top=high?H:r(3.33,4.78);
    if(!high)put((left+right)/2,top,(far+rear)/2,right-left,.2,length,M.ceiling);
    for(let z=far+.25;z<rear;z+=r(2.5,4.15)){
      put((left+right)/2,top-.27,z,right-left+.44,.27,.176,M.wood);
      if(z>landing+.4&&z<first){
        lantern(r(-.6,.6),z,top-r(1.9,2.43),top,1.43);
        if(top>5)lantern(-d*r(1.6,2.1),z+.29,3.21,top,1);
      }
    }
    for(let x=left;x<=right;x+=1.49)put(x,top-.115,(rear+far)/2,.115,.121,length,M.panel);
    // Small details can themselves be bisected, down to the thin stair nosing.
    const runnerWidth=r(1.32,2.34);
    put(0,.002,(first+far)/2,runnerWidth,.012,first-far,M.rug);
    if(opposite>3.48)reading(frame(-d*(opposite-.99),head-2.1,Math.PI/2),r(2,3.38));
    // Secondary runs use the remaining space past the primary gallery.
    for(let k=0;k<9;k++){
      const v=k%2?far-r(.9,8.6):rear+r(.9,7.3);
      const q=frame(r(-13,13),v,r(-.79,.79));
      const length=r(3.3,9);
      divide(q,-length/2,length/2,r(3,5.99),[[0,r(1.4,2.9)]],either());
    }
    return boxes;
  }
  return {shell,edition,finish,rise:Y,radius:40};
})();
