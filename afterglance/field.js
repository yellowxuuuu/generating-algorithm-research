// Positive values are navigable air. One 3-D zero set defines all the
// surfaces, including the unseen side of a vault. No room or prop list.
const Strata = (() => {
  const {sin,cos,hypot,abs,sqrt,min,max}=Math;
  const step=.25, levels=56, bottom=-3;
  function random(seed){
    return ()=>{
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      return seed/4294967296;
    };
  }
  function smoothMin(a,b,r){
    const h=max(0,r-abs(a-b));
    return min(a,b)-h*h*(.25/r);
  }
  function ramp(x){return x<=0?0:x>=1?1:x*x*(3-2*x);}
  class Recipe {
    constructor(seed,opening=false){
      const rnd=random(seed);
      this.opening=opening;
      this.phase=Array.from({length:17},()=>rnd()*6.28318);
      const a=opening?0:rnd()*6.28318;
      this.c=cos(a);this.s=sin(a);
      this.scale=.75+.49*rnd();
      this.hall=2.92+rnd()*1.63;
      this.sky=4.9+2.43*rnd();
      this.lean=rnd()*.67-.335;
      this.mass=.49+rnd()*.86;
      this.pitch=.75+.56*rnd();
      this.color=rnd();
      this.arc=.4+rnd()*.96;
      this.bands=1.2+rnd()*1.84;
      this.flute=rnd()**2*.32;
      this.cant=.15+.72*rnd();
      this.rise=.49+.73*rnd();
    }

    // Rotate and bend independent wavelengths before taking any intersection.
    // A single column shares the horizontal terms, but every sample has
    // its own height-dependent section and can be preserved independently.
    column(x,z,out,matter,base){
      const p=this.phase,start=this.opening;
      const u=x*this.c+z*this.s, v=z*this.c-x*this.s;
      const a=u+1.96*sin(.326*v+p[1])+.93*cos(.246*u+.14*v+p[4]);
      const b=v+2.32*sin(.292*u+p[5])+.76*sin(.61*v-.28*u+p[2]);
      const h=.21*sin(.44*a+.17*b+p[6])+.46*sin(.172*b-.12*a+p[1])+
        .19*cos(.36*b-.23*a+p[5]);
      const stepWave=.53*sin(.33*u-.14*v+p[9])+.43*cos(.281*b+.063*a+p[10]);
      const floor=h+this.rise*(ramp(1.28*stepWave+.5)-.5)+
        .14*sin(.77*v-.33*u+p[0])+.034*sin(2.37*a+1.19*b);
      const loop=sin(a*this.scale*.343+p[0])+.73*cos(b*.32+p[1])+.39*sin(.5*u+.27*v+p[2]);
      const wall=3.36*loop;
      const open=sin(.42*b+.195*a+p[11])+.43*sin(.4*u-.18*v+p[6]);
      const arc=sin(.266*b-.161*u+p[12])+.72*cos(.318*a+p[7]);
      const spine=sin(.351*a-.131*b+p[8])*2.92;
      const cross=sin(.38*b+.107*a+p[3])*3.5;
      const post=sqrt(spine*spine+cross*cross)-this.mass;
      const folds=.21*cos(a*2.46+b*.93+p[13])+.077*sin(b*4.9-.25*a);
      const roof=this.sky+1.19*cos(.277*b+p[5])+1.21*sin(.356*a+.173*b+p[10])+
        .61*sin(.44*u-.461*v+p[7])+folds;
      const level=3.81+1.26*sin(.29*u-.32*v+p[14]);
      const ledge=abs(2.77*arc)-this.bands;
      const throat=this.arc*open*2.96;
      const fluting=this.flute*(.6+.4*cos(.4*a+p[7]))*sin(3.78*b+.69*a+p[0]);
      // Sloped, offset sections for paired vaulted passages. Their ellipses
      // cross at different heights, sometimes leaving a bridge between them.
      const groove=sin(.243*a+.141*b+p[11])*3.38;
      const lift=1.67+.84*cos(.263*b+p[13]);
      const lean=this.cant*sin(.352*b+p[3]);
      const depth=1.66+.84*cos(.307*a-.052*b+p[2]);
      const cornice=.28+.32*sin(.71*u+.26*v+p[8]);
      const tint=.48+.26*sin(.263*a-.183*b+p[15])+.17*cos(.48*u+.206*v+p[14])+.2*(this.color-.5);
      // A short clearing gives the camera room at spawn. Its centreline
      // meanders, leans and loses its banks independently on the two sides.
      const path=x+.96*sin(.34*z*this.pitch+p[7])+.38*cos(.66*z+p[8])+
        .97*sin(.212*z+p[2])+.133*z*cos(p[0]);
      const opening=ramp((13-hypot(x,z))/6.3);
      const width0=this.hall+.83*cos(.535*z+p[3])+.25*sin(.37*x+p[9]);
      const f=start?floor*(1-.57*opening):floor;
      const high=start?roof+opening*(this.sky+.63+1.32*cos(.361*z+p[11])+.82*sin(.633*x+p[12])+folds-roof):roof;
      const seam=start?abs(3.17*sin(.476*z*this.pitch-.17*x+p[1]))-.57:0;
      const arrival=start?ramp((6.4-hypot(x,z))/4.4):0;
      for(let j=0;j<levels;j++){
        const y=bottom+j*step, up=y-f,down=high-y;
        const cap=max(0,2.42-down),foot=max(0,.47-up);
        const branch=.334*cap*cap+.81*foot*foot;
        const yp=y-2.5;
        const edge=abs(wall+yp*this.lean+.039*yp*yp)-this.mass-.58*branch+fluting;
        const pier=post-branch+.081*yp*open+fluting*.39;
        const gap=throat+.89-.299*max(0,y-1.51)**2;
        let ribs=smoothMin(-smoothMin(-edge,-gap,.51),pier,.69);
        const soffit=abs(y-level)-.328-.07*arc;
        const fin=-smoothMin(-ledge+.28*max(0,yp-2)-yp*lean*.32,-soffit,.43);
        ribs=smoothMin(ribs,fin,.47);
        const section=groove+yp*lean;
        const vault=depth-.5*(section*section+.84*(y-lift)**2);
        ribs=-smoothMin(-ribs,-vault,.58);
        // Folded roof plates grow down from the vault. All cuts stay inside
        // the floor/roof envelope, including after a partial field rewrite.
        const plate=-smoothMin(.17-abs(cornice+yp*.067),1.18-down,.27);
        ribs=smoothMin(ribs,plate,.35);
        if(start&&opening>0){
          const X=abs(path+.083*yp);
          const side=width0-X-.77*branch;
          const passage=abs(X-width0)-.79-.65*branch;
          const portals=1.32-seam-.28*max(0,y-1.86)**2;
          const strut=-smoothMin(-passage-fluting,-portals,.5);
          const wall0=smoothMin(strut,-smoothMin(-side-1.47,-ribs,.41),.44);
          const balcony=-smoothMin(-side-.87,-abs(y-3.56-.41*sin(.41*z))+.286,.41);
          const first=smoothMin(wall0,balcony,.5);
          ribs+=(first-ribs)*opening;
          // Round the clearance capsule into the generated surroundings.
          ribs=-smoothMin(-ribs,3.5-5.22*arrival+max(0,y-2.21)**2,.7);
        }
        // Fillets are smooth unions in volume. Concave and convex sections
        // can fuse and separate without preserving any old triangle indices.
        const top=smoothMin(ribs,down,1.14);
        out[base+j]=smoothMin(up,top,.32);
        matter[base+j]=tint+.036*yp*open;
      }
    }
  }
  return {step,levels,bottom,Recipe,random,ramp};
})();

