// All secondary lighting is a function of the visible fragments. There are
// no moving lights, world shadow maps, entities or offscreen reflections.
const Stone=(()=>{
  const T=THREE;
  const vertexShader=`
    attribute float pigment;
    varying vec3 P, N;
    varying float patina;
    void main(){
      P=position;N=normal;patina=pigment;
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`;
  const fragmentShader=`
    varying vec3 P, N;
    varying float patina;
    uniform highp sampler3D grain;
    float sat(float v){return clamp(v,0.,1.);}
    float noise(vec3 p){return texture(grain,p/48.).r-.5;}
    float line(float x,float halfWidth){
      float aa=max(.0005,.68*fwidth(x));
      return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(x));
    }
    float stripe(float position,float width){
      float m=abs(fract(position+.5)-.5);
      float aa=max(.0001,fwidth(position)*.62);
      return (1.-smoothstep(width-aa,width+aa,m))*(1.-smoothstep(.18,.48,aa));
    }
    void main(){
      vec3 V=normalize(cameraPosition-P);
      vec3 n=normalize(N);
      if(dot(n,V)<0.)n=-n;
      vec3 r=reflect(-V,n);
      float y=P.y;
      float distanceToEye=distance(P,cameraPosition);
      float grit=noise(P*108.)*.32+noise(P*41.)*.43+noise(P*15.)*.34;
      float cloud=noise(P*.96)+.54*noise(P*2.06)+.22*noise(P*5.31);
      float mineral=cloud*.62+grit*.35;
      float flow=patina*.87+.21*sin(P.z*.46+P.x*.61);
      float level=y+.24*sin(P.x*.63+P.z*.59)+.33*sin(.31*P.z-P.x*.56)+.46*flow;
      float basePlane=smoothstep(.52,.92,n.y)*(1.-smoothstep(.98,1.9,y));
      float roof=smoothstep(.28,.83,-n.y)*smoothstep(2.3,4.5,y);
      float vertical=1.-abs(n.y);
      float ridges=sin(12.1*level);
      float subtle=stripe(level*3.86,.018);
      float seam=stripe((level-.07)*.956,.006);
      float seamShadow=stripe((level-.083)*.956,.018);
      float cut=stripe(level*.476-.143,.042);
      float bright=stripe(level*.476-.143,.008);
      float linework=(1.-basePlane)*(.46+.54*vertical);
      float band=smoothstep(.14,.48,patina+.15*sin(level*1.04));
      vec3 dark=vec3(.09,.166,.196);
      vec3 bone=mix(vec3(.56,.422,.283),vec3(.855,.794,.65),smoothstep(.14,.72,patina+.19));
      vec3 porcelain=mix(dark,bone,band);
      porcelain*=1.+.1*mineral+.032*ridges;
      porcelain*=1.-linework*(.17*subtle+.35*seamShadow+.47*seam);
      // Veins in the floor and fine brass inlays wrap all the way up a ramp.
      float vein=sin(P.x*.94-P.z*.66+flow*7.1+.93*cloud);
      vec3 basalt=vec3(.106,.16,.182)*(.95+.3*mineral+.115*vein);
      basalt+=vec3(.082,.106,.117)*line(vein-.32,.014);
      float channel=P.x*.145+.43*flow+.14*sin(P.z*.74)+.13*y;
      float wire=stripe(channel,.003)+.52*stripe(channel+.013,.0017);
      vec3 base=mix(porcelain,basalt,basePlane);
      float metal=sat((wire+.8*stripe((channel-.34)*.5,.002))*basePlane+
                       linework*(cut+stripe(level*.476-.19,.002)));
      base=mix(base,vec3(.55,.255,.073),metal);
      vec3 amber=vec3(1.,.56,.215),blue=vec3(.17,.71,.94);
      vec3 tint=mix(blue,amber,smoothstep(.22,.56,flow));
      float fresnel=pow(1.-sat(dot(n,V)),3.);
      float pool=.5+.5*sin(.466*P.x-.624*P.z+.94*flow);
      float sun=sat(dot(n,normalize(vec3(-.45,.63,.41))));
      float skyline=smoothstep(.1,.97,n.y*.5+.5);
      float core=exp(-.94*abs(y-3.15));
      float sky=smoothstep(3.4,7.2,y);
      float shaft=smoothstep(.36,.96,pool)*(.34+.66*sun);
      vec3 indirect=mix(vec3(.041,.068,.096),vec3(.226,.383,.446),skyline);
      indirect+=vec3(.159,.091,.044)*(.18+core+sky);
      indirect+=vec3(1.21,.81,.38)*shaft+.226*tint*core;
      indirect*=.55+.5*sun+.42*sky;
      vec3 col=base*indirect;
      float edging=abs(fract(level*.476-.143+.5)-.5);
      float groove=exp(-17.*edging);
      float low=abs(level-.61);
      float lowlight=exp(-5.*low);
      float trim=bright*linework*(.33+.67*band)+vertical*line(level-.61,.021);
      col+=tint*(.21*groove*linework+.13*lowlight+2.65*trim);
      col+=mix(tint,vec3(1.,.826,.53),.56)*metal*(.14+.72*fresnel+.49*sun);
      // Luminous folds high in the roof, with a ribbed bronze underside.
      float crown=.5+.5*sin(.78*P.x+.327*P.z+2.81*flow+.34*y);
      float slit=smoothstep(.68,.84,crown)*roof;
      col+=roof*(.125+.41*pool)*tint;
      col+=slit*vec3(1.,.867,.653)*(2.9+.17*ridges);
      col+=vec3(.29,.467,.511)*sky*(.19+.81*sun);
      // Broad, unchanging specular lobes from an analytic environment.
      float gloss=pow(sat(dot(r,normalize(vec3(.48,.56,-.9)))),15.);
      float streak=.5+.5*sin(3.1*r.x+3.5*r.z+.52*P.x-.22*P.z+2.2*flow);
      vec3 reflection=mix(vec3(.094,.25,.34),vec3(1.,.59,.275),streak);
      col+=reflection*(.05+gloss+.24*streak)*basePlane*(.16+fresnel*.95);
      col+=tint*(.06+.4*metal)*fresnel+vec3(1.,.83,.47)*gloss*.18;
      col+=.043*grit;
      float f=smoothstep(2.,22.,distanceToEye);
      vec3 fog=mix(vec3(.048,.123,.197),vec3(.413,.604,.734),.35+.36*V.z-.22*V.y);
      col=mix(col,fog,f*.62);
      col=mix(col,vec3(.087,.164,.21),smoothstep(15.,22.6,distanceToEye));
      gl_FragColor=vec4(max(col,vec3(.001)),1.);
    }`;

  function material(){
    const rnd=Strata.random(92217);
    const grain=new T.Data3DTexture(Uint8Array.from({length:48**3},()=>rnd()*256),48,48,48);
    grain.format=T.RedFormat;
    grain.wrapS=grain.wrapT=grain.wrapR=T.RepeatWrapping;
    grain.magFilter=grain.minFilter=T.LinearFilter;
    grain.needsUpdate=true;
    return new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,uniforms:{grain:{value:grain}}});
  }

  const finish=`
    uniform sampler2D image,depth;
    uniform vec2 pixel,lens;
    uniform mat3 worldAxes;
    uniform vec2 limits;
    varying vec2 st;
    float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00583))));}
    vec3 viewPoint(vec2 uv){
      float z=texture2D(depth,uv).x;
      float d=limits.x*limits.y/(limits.y-z*(limits.y-limits.x));
      return vec3((uv*2.-1.)*lens*d,-d);
    }
    void main(){
      vec3 pos=viewPoint(st);
      vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
      float ao=0.;
      vec3 glow=vec3(0.);
      float seed=hash(gl_FragCoord.xy);
      vec2 angle=vec2(cos(seed*6.283),sin(seed*6.283));
      mat2 spin=mat2(-.7374,.6755,-.6755,-.7374);
      float scale=min(.15,.67/(-pos.z*lens.y));
      for(int i=0;i<15;i++){
        float r=(float(i)+.7)/15.;
        vec2 off=angle*vec2(pixel.x/pixel.y,1.);
        vec3 v=viewPoint(st+off*scale*(.016+r*r))-pos;
        float len=max(.001,length(v));
        ao+=max(0.,dot(N,v)/len-.095)*max(0.,1.-len*.82);
        vec3 s=texture2D(image,st+off*(.001+.061*r*r)).rgb;
        glow+=max(s-vec3(.89),vec3(0.))/(1.+r*3.);
        angle=spin*angle;
      }
      vec3 c=texture2D(image,st).rgb;
      // Continue the haze through the far clip, including rays with no
      // depth sample. It depends only on the viewing ray and not on the
      // positions of distant triangles being retired behind the haze.
      vec3 ray=worldAxes*normalize(pos);
      float horizon=exp(-4.7*abs(ray.y-.041));
      float drift=.5+.5*sin(ray.x*7.+ray.z*5.+ray.y*2.);
      float spill=pow(max(0.,dot(ray,normalize(vec3(-.277,.086,-.95)))),12.);
      vec3 mist=vec3(.046,.15,.215)*(.43+drift*.73+.82*ray.y)+
        vec3(.186,.186,.143)*horizon*(.46+.45*drift)+vec3(.71,.381,.167)*spill;
      c+=smoothstep(8.,22.4,length(pos))*(mist-vec3(.087,.164,.21));
      float visibility=exp(-.315*ao*(1.-smoothstep(10.,18.,-pos.z)));
      c*=mix(vec3(.075,.156,.21),vec3(1.),visibility);
#ifdef CONTACT
      // Trace toward the high window in the visible depth buffer. An
      // unseen object can never cast a moving shadow across this image.
      vec3 sun=normalize(vec3(-.67,1.,.43))*worldAxes;
      if(dot(N,sun)>.15&&pos.z> -9.){
        float shadow=0.;
        for(int i=0;i<12;i++){
          float k=(float(i)+seed+.7)/12.7;
          vec3 q=pos+N*.009+sun*(.018+.81*k*k);
          if(q.z>=-.04)break;
          vec2 uv=.5-.5*q.xy/(q.z*lens);
          if(any(greaterThan(abs(uv-.5),vec2(.498))))break;
          float dz=viewPoint(uv).z-q.z;
          float occluder=smoothstep(.006,.037,dz)*(1.-smoothstep(.11,.33,dz));
          shadow=max(shadow,occluder*(1.-k*k));
        }
        c*=mix(vec3(1.),vec3(.40,.49,.64),shadow);
      }
#endif
      c+=glow*.039;
      c=max(c,vec3(.0001));
      c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
      c=pow(clamp(c,0.,1.),vec3(.588));
      c+=(seed-.5)*.019;
      gl_FragColor=vec4(c,1.);
    }`;
  function display(renderer,scene,camera){
    const target=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has('EXT_color_buffer_float')?
      T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(1,1)});
    const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
    const uniforms={
      image:{value:target.texture},depth:{value:target.depthTexture},worldAxes:{value:new T.Matrix3()},
      lens:{value:new T.Vector2()},pixel:{value:new T.Vector2()},limits:{value:new T.Vector2(camera.near,camera.far)}
    };
    screen.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms,depthWrite:false,depthTest:false,
      vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      defines:scene.userData.contact?{CONTACT:1}:{},fragmentShader:finish
    })));
    const size=new T.Vector2();
    renderer.setClearColor(new T.Color(.087,.164,.21));
    // Inspect the same live indices; rebuilding a second mesh here would
    // hide the very boundary inconsistencies the inspection is meant to show.
    const lines=new T.ShaderMaterial({
      wireframe:true,transparent:true,depthWrite:false,
      uniforms:{clipRadius:{value:0},cut:{value:0}},
      vertexShader:`varying float depth,level;varying vec3 offset;
        void main(){
          vec4 eye=modelViewMatrix*vec4(position,1.);
          offset=eye.xyz;
          level=position.y;
          depth=-eye.z;
          gl_Position=projectionMatrix*eye;
          gl_Position.z-=.00007*gl_Position.w;
        }`,
      fragmentShader:`varying float depth,level;varying vec3 offset;uniform float clipRadius,cut;
        void main(){if((cut>0.&&level>cut)||(clipRadius>0.&&length(offset)>clipRadius))discard;
          gl_FragColor=vec4(.003,.027,.044,.87*(1.-smoothstep(3.,13.,depth)));}`
    });
    return wire=>{
      renderer.getDrawingBufferSize(size);
      uniforms.limits.value.set(camera.near,camera.far);
      lines.uniforms.clipRadius.value=camera.userData.clipRadius||0;
      lines.uniforms.cut.value=camera.userData.cut||0;
      target.setSize(size.x,size.y);
      uniforms.pixel.value.set(1/size.x,1/size.y);
      uniforms.worldAxes.value.setFromMatrix4(camera.matrixWorld);
      uniforms.lens.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);
      if(wire){
        renderer.autoClear=false;
        scene.overrideMaterial=lines;
        renderer.render(scene,camera);
        scene.overrideMaterial=null;
        renderer.autoClear=true;
      }
      renderer.setRenderTarget(null);
      renderer.render(screen,ortho);
    };
  }
  return {material,display};
})();
