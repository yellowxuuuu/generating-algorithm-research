"use strict";
// Local mesh coordinates keep texture scales and room lighting stable on long walks.
function homeFinish(wing=false){
  return new THREE.ShaderMaterial({
    defines:wing?{WING:1}:{},
    uniforms:{cut:{value:0},flash:{value:0},radius:{value:Home.FAR}},
    vertexShader:`
      attribute vec4 finish;
      attribute vec4 region;
      varying vec3 eyeVec;
      varying vec3 P,N;
      varying vec4 F,R;
      void main(){
        eyeVec=(-(modelViewMatrix*vec4(position,1.)).xyz)*mat3(viewMatrix); P=position; N=normal; F=finish; R=region;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
    uniform float cut,flash,radius;
    varying vec3 eyeVec;
    varying vec3 P,N;
    varying vec4 F,R;
    float sat(float x){return clamp(x,0.,1.);}
    float h(vec2 p){
      vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
      p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
    }
    float stripe(float x,float w){
      float d=abs(fract(x+.5)-.5),a=clamp(.62*fwidth(x),.0001,.49);
      return (1.-smoothstep(w-a,w+a,d))*(1.-smoothstep(.18,.6,a));
    }
    vec3 outside(vec3 ray){
      float season=R.x,az=atan(ray.z,ray.x)+season*1.72,y=ray.y;
      float dusk=step(.63,season);
      float sun=pow(sat(dot(ray,normalize(vec3(-.64,.23,-.73)))),13.);
      vec3 sky=mix(vec3(2.55,2.23,1.65),vec3(.74,1.47,2.24),smoothstep(.01,.67,y));
      sky+=sun*vec3(5.,3.5,1.72);
      for(int k=0;k<3;k++){
        float f=float(k),x=az*(4.+f*2.)+f*42.;
        float ridge=.19-.087*f+.165*(noise(vec2(x,.5))-.5)+.037*noise(vec2(x*6.,1.))+.011*noise(vec2(x*48.,1.));
        sky=mix(sky,mix(vec3(1.25,1.45,1.47),vec3(.15,.32,.32),f*.5),1.-smoothstep(ridge-.002,ridge+.001,y));
      }
      // Pine crowns shift relative to the distant hills as the eye moves.
      vec2 hit=P.xz+ray.xz*9.;
      float t=(abs(N.x)>.5?hit.y:hit.x)*(.65+season*.53)+season*21.;
      float v=(P.y+ray.y*9.)*.26;
      for(int j=-1;j<=1;j++){
        float i=floor(t)+float(j),rnd=h(vec2(i,3.));
        float d=abs(t-i-.28-.4*rnd),a=1.-(v+.36)/(1.+rnd*1.07);
        float b=a*(.52+.14*sin(50.*a+i)+.21*noise(vec2(t*20.,a*104.)));
        sky=mix(sky,vec3(.046,.137,.115)+.14*rnd,sat((b-d)*75.));
      }
      if(season<.27){
        // A band of water and a distant shore.
        if(y<-.024){
          float glint=sin((1.+noise(vec2(t*1.6,y*271.)))*93.);
          sky=mix(vec3(.095,.388,.47),vec3(.53,.86,.91),.7+glint*.23);
        }
      }else if(season>.72){
        float roof=.06+.38*h(vec2(floor(t*.5),season));
        if(y<roof){
          vec2 pane=vec2(t*4.,y*27.);
          sky=vec3(.088,.122,.211)+.19*h(vec2(floor(t*.5),season+.55));
          if(fract(pane.x)<.53&&fract(pane.y)<.54&&h(floor(pane))>.61)
            sky+=vec3(1.73,.76,.24);
        }
      }
      return mix(sky*.92+vec3(.074,.094,.081),sky*vec3(.72,.3,.235)+vec3(.19,.066,.096),dusk);
    }
    void main(){
      if(length(eyeVec)>radius||(cut>0.&&P.y>cut))discard;
      vec3 n=normalize(N),view=normalize(eyeVec);
      vec2 u=abs(n.y)>.7?P.xz:vec2(abs(n.x)>.7?P.z:P.x,P.y);

      vec3 col=F.rgb;
      int id=int(F.a+.5);
      float fleck=noise(u*128.);
      float shine=0.,ao=1.,glow=0.;
#ifdef WING
      // Use only fragment-local coordinates. A shadow from an invisible
      // moved prop would otherwise betray an edit on a lit, visible wall.
      float facing=sat(dot(view,n));
      float rimLight=pow(1.-facing,3.);
      vec3 reflected=reflect(-view,n);
      float sheen=pow(sat(dot(reflected,normalize(vec3(.45,.64,.36)))),12.);
      if(id==0&&abs(n.y)<.05&&P.y>.7&&P.y<3.06&&R.y>1.9){
        vec2 t=u*vec2(2.67,2.26);
        t.x+=floor(t.y)*.5;
        vec2 q=abs(fract(t)-.5);
        float pattern=1.-smoothstep(.007,.018,abs(q.x*.88+q.y-.423));
        float petal=1.-smoothstep(.058,.073,length((q-.132)*vec2(1.25,.75)+vec2(0.,q.x*.29)));
        col*=vec3(.78,.81,.73)*(.98-.13*pattern-.14*petal-.13*stripe(t.x,.008));
        col*=.72+.28*smoothstep(0.,.29,min(P.y-.7,3.06-P.y));
      }
      if(id==9){
        col+=vec3(.85,.48,.17)*(.19+rimLight+sheen*2.+.3*stripe(reflected.y*2.4,.09));
      }
      if(id==12){
        shine=.21*rimLight+.75*sheen;
        col*=.84+.21*fleck;
      }
      if(id==13){
        vec2 pq=u*6.;
        float r=abs(fract(pq.x)-.5)+abs(fract(pq.y)-.5);
        float weave=stripe(r*1.95,.044)+.6*stripe((u.x+u.y)*61.,.097);
        col=mix(col,vec3(.95,.63,.25),.29*weave+.44*(1.-smoothstep(.07,.1,r)));
        col*=.78+.45*fleck;
      }
      if(id==15)col+=vec3(.055,.095,.021)*sat(n.y+.4);
#endif
      if(id==6){
        col=outside(-view);
        if(R.y>0.)col=mix(col,vec3(.91,.6,.33),.76+.16*stripe(P.y*22.,.2));
        gl_FragColor=vec4(col+vec3(.05,.65,.42)*flash,1.);return;
      }
      if(id==5){
        col*=1.09-.15*stripe(P.y*78.,.075)+.07*fleck;
        gl_FragColor=vec4(col,1.);return;
      }
      if(id==1||id==2||id==3||id==8){
        vec2 wood=id==1?u.yx:u;
        if(id==2)wood=u;
        if(id==3||id==8){
          vec2 d=min(P.xz-R.xy,R.zw-P.xz);
          ao=.56+.44*smoothstep(0.,.67,min(d.x,d.y));
          vec2 center=(R.xy+R.zw)*.5;
          vec2 rr=(P.xz-center);
          glow=(id==8?1.1:.43)/(1.+dot(rr,rr)*.91);
        }
        if(id==3){
          float row=floor(wood.y*5.6);
          float offset=h(vec2(row,1.));
          vec2 board=vec2(wood.x*.61+offset,wood.y*5.6);
          col*=.78+.42*h(floor(board));
          col*=1.-.47*max(stripe(board.x,.002),stripe(board.y,.013));
          wood.y+=offset*17.;
          float fresnel=pow(1.-sat(view.y),3.);
          float reflection=abs(view.x)>abs(view.z)?view.z:view.x;
          shine=fresnel*(.11+.29*pow(1.-abs(reflection),3.))*(.6+.4*noise(wood*vec2(.8,77.)));
        }
        if(id==8){
          col*=1.-.46*stripe(u.y*4.,.026);
          wood=u;
        }
        float w=wood.y*12.+.61*noise(wood*vec2(1.7,5.6));
        col*=.72+.26*noise(vec2(wood.x*1.5,w*7.))+.22*noise(vec2(wood.x*.57,w));
      }else if(id==4){
        vec2 v=(u-R.xy)/R.zw;
        float d=min(.5-abs(v.x),.5-abs(v.y));
        col=mix(col,vec3(.69,.41,.2),stripe(d*23.,.1)*step(d,.102));
        col*=.8+.16*stripe((v.x+v.y)*14.,.16)+.14*stripe((v.x-v.y)*14.,.16);
        col*=.76+.43*fleck;
        glow=.29;
      }else if(id==7){
        vec2 v=(u-R.xy)/R.zw;
        float k=F.b;
        col=mix(vec3(.89,.72,.48),vec3(.43,.76,.87),k);
        vec2 disc=(v-vec2(.24-k*.5,.17))*R.zw;
        col=mix(col,vec3(.74,.151,.04),1.-smoothstep(.175,.18,length(disc)));
        float ridge=.105*sin(v.x*5.+k*18.)+.04*noise(11.*v)+.012*fleck;
        if(v.y<ridge)col=mix(vec3(.102,.264,.244),vec3(.34,.13,.11),k);
        if(v.y<-.12+.11*sin(v.x*6.+k*18.+2.)+.025*noise(v*22.))col=vec3(.028,.081,.099);
        if(v.y<-.32+.055*cos(v.x*8.+k*18.))col=vec3(.47,.247,.084);
        col*=.91+.2*fleck;
      }else if(id==9){
        float f=pow(1.-abs(dot(view,n)),3.);
        col*=.7+f+1.8*pow(sat(dot(reflect(-view,n),normalize(vec3(-.5,1.,-.9)))),16.);
      }else if(id==10){
        col*=.79+.35*fleck+.09*stripe(u.x*133.,.2);
      }else{
        col*=.94+.081*fleck+.035*noise(u*2.);
      }
      if(R.w<0.&&id!=4&&id!=7&&id!=3&&id!=8){
        // A localized pool beneath a wall light. It moves with its wall.
        float dx=abs(u.x-R.x),dy=P.y-R.y;
        glow+=1.37*exp(-1.16*abs(dy)-2.9*dx*dx/(.2+abs(dy)));
      }
      if(id==0||id==1||id==2){
        ao*=.63+.37*smoothstep(.0,.39,min(P.y,3.26-P.y));
      }
      vec3 ambient=vec3(.418,.48,.567)*(.96+.17*n.y-.1*n.x+.085*n.z);
      float sun=0.;
      if(id==3||id==8){
        vec2 delta=min(P.xz-R.xy,R.zw-P.xz);
        float rim=exp(-min(delta.x,delta.y)*.91);
        ambient+=vec3(.13,.19,.245)*rim;
        sun=.22*exp(-.65*abs(delta.y-.75))*step(.0,n.y)*(.68+.32*noise(P.xz*2.));
      }
      if(id==11){
        glow+=1.75*exp(-2.3*length(P.xz-R.xy));
      }
#ifdef WING
      if(id==1||id==2){
        float lines=noise(vec2(u.x*4.,u.y*7.));
        col*=.79+.33*lines;
        shine+=.09*sheen+.05*rimLight;
      }
      if(id==4){
        vec2 p=(u-R.xy)/R.zw;
        vec2 t=abs(p);
        float d=length(t);
        float a=atan(t.y,t.x);
        float motif=d-.168-.024*cos(a*12.);
        float embroidery=stripe(motif*10.,.053)*step(d,.29)+stripe((t.x+t.y)*11.,.07)*step(.34,max(t.x,t.y));
        col=mix(col,vec3(.77,.48,.19),.6*sat(embroidery));
      }
      if(id==3||id==4){
        vec2 q=P.xz+vec2(.32,1.42);
        float light=exp(-.39*dot(q,q));
        float bars=1.-smoothstep(.42,.49,abs(fract((q.x-q.y*.46)*1.36)-.5));
        sun+=light*(.19+.76*bars);
      }
      if(id==8)glow*=.54;
      if(id==10||id==13)shine+=rimLight*.094;
      ambient*=vec3(.58,.72,.84)+vec3(.4,.29,.13)*sat(.21+n.y*.78);
      ambient+=vec3(.34,.17,.056)*sat(dot(n,normalize(vec3(-.67,.54,.43))));
      ao*=.65+.35*smoothstep(0.,.33,P.y+.022);
      if(id==3||id==4)ao=1.;
#endif
      vec3 lit=col*(ambient+vec3(1.24,.74,.356)*glow+sun*vec3(3.9,2.32,1.04))*ao;
      lit+=vec3(.63,.69,.76)*shine;
      lit+=(flash<0.?R.w*2.9:flash)*vec3(.08,.73,.49);
      gl_FragColor=vec4(lit,1.);
    }`
  });
}
