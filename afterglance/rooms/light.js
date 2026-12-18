"use strict";
// A static sky, baked room bounds and local coordinates on each surface.
// Nothing in the lighting reads the latest list of rooms, doors or lights.
function roomFinish(outer){
  return new THREE.ShaderMaterial({
    uniforms:{extent:{value:new THREE.Vector2(outer[2],outer[3])}},
    vertexShader:`
      attribute vec4 finish;
      attribute vec4 region;
      varying vec3 P,N;
      varying vec4 F,R;
      void main(){
        P=position; N=normal; F=finish; R=region;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
    uniform vec2 extent;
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
      float az=atan(ray.z,ray.x),y=ray.y;
      float sun=pow(sat(dot(ray,normalize(vec3(-.64,.23,-.73)))),13.);
      vec3 sky=mix(vec3(2.55,2.23,1.65),vec3(.74,1.47,2.24),smoothstep(.01,.67,y));
      sky+=sun*vec3(5.,3.5,1.72);
      for(int k=0;k<3;k++){
        float f=float(k),x=az*(4.+f*2.)+f*42.;
        float ridge=.19-.087*f+.165*(noise(vec2(x,.5))-.5)+.037*noise(vec2(x*6.,1.))+.011*noise(vec2(x*48.,1.));
        sky=mix(sky,mix(vec3(1.25,1.45,1.47),vec3(.15,.32,.32),f*.5),1.-smoothstep(ridge-.002,ridge+.001,y));
      }
      // Pine crowns seen through the perimeter windows, with parallax.
      vec2 hit=P.xz+ray.xz*9.;
      float t=(abs(N.x)>.5?hit.y:hit.x)*.76;
      float v=(P.y+ray.y*9.)*.26;
      for(int j=-1;j<=1;j++){
        float i=floor(t)+float(j),rnd=h(vec2(i,3.));
        float d=abs(t-i-.28-.4*rnd),a=1.-(v+.36)/(1.+rnd*1.07);
        float b=a*(.52+.14*sin(50.*a+i)+.21*noise(vec2(t*20.,a*104.)));
        sky=mix(sky,vec3(.046,.137,.115)+.14*rnd,sat((b-d)*75.));
      }
      return sky*.85+vec3(.12,.117,.088);
    }
    void main(){
      vec3 n=normalize(N),eye=cameraPosition-P,view=normalize(eye);
      vec2 u=abs(n.y)>.7?P.xz:vec2(abs(n.x)>.7?P.z:P.x,P.y);
      vec2 win=extent-abs(P.xz);
      float edge=min(win.x,win.y);
      vec3 col=F.rgb;
      int id=int(F.a+.5);
      float fleck=noise(u*128.);
      float band=0.,shine=0.,ao=1.,glow=0.;
      if(id==6){gl_FragColor=vec4(outside(-view),1.);return;}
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
        float k=h(floor(R.xy));
        vec2 disc=(v-vec2(.24-k*.5,.17))*R.zw;
        col=mix(col,vec3(.74,.151,.04),1.-smoothstep(.175,.18,length(disc)));
        float ridge=.105*sin(v.x*5.+k*18.)+.04*noise(11.*v)+.012*fleck;
        if(v.y<ridge)col=vec3(.102,.264,.244);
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
      float rim=exp(-max(0.,edge)*.52);
      ambient+=vec3(.84,.94,1.1)*rim;
      vec2 at=extent+P.xz;
      float rise=3.04-P.y;
      float x=at.x-.71*rise,z=at.y-1.13*rise;
      float t=x<z?P.z-at.x*1.13/.71:P.x-at.y*.71/1.13;
      float sy=P.y+min(at.x/.71,at.y/1.13);
      float sun=(1.-smoothstep(2.91,3.07,sy))*smoothstep(.4,.56,sy);
      sun*=1.-.92*max(stripe(t/1.22,.046),stripe((sy-.62)/2.0,.035));
      sun*=sat(dot(n,normalize(vec3(-.71,1.,-1.13))));
      sun*=smoothstep(.09,.71,noise(vec2(t,sy)*.99)+.21*noise(vec2(t,sy)*8.));
      vec3 lit=col*(ambient+vec3(1.24,.74,.356)*glow+sun*vec3(3.9,2.32,1.04))*ao;
      lit+=vec3(.63,.69,.76)*shine;
      gl_FragColor=vec4(lit,1.);
    }`
  });
}
