// No external textures or moving lights. World-space daylight and local
// finish coordinates stay fixed even when a neighbouring fragment is cut.
const Paper=(()=>{
  function material(){
    return new THREE.ShaderMaterial({
      vertexShader:`
        attribute vec4 finish;
        varying vec3 P,N;
        varying vec4 F;
        void main(){
          P=position; N=normal; F=finish;
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 P,N;
        varying vec4 F;
        float sat(float x){return clamp(x,0.,1.);}
        float hash(vec2 p){
          vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
          q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        float noise(vec2 p){
          vec2 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),
                     mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),f.x),f.y);
        }
        float band(float x,float w){
          float d=abs(fract(x+.5)-.5),a=max(.0001,fwidth(x)*.6);
          return (1.-smoothstep(w-a,w+a,d))*(1.-smoothstep(.16,.66,a));
        }
        float rule(float x,float width){
          float a=max(.0001,fwidth(x)*.55);
          return 1.-smoothstep(width-a,width+a,abs(x));
        }
        vec3 brass=vec3(.79,.423,.113),walnut=vec3(.222,.082,.033);
        vec3 timber(vec2 uv,float seed){
          float wave=.17*sin(uv.y*2.7+seed*7.)+.7*noise(uv*vec2(1.3,.47));
          float broad=noise(uv*vec2(4.,.4)+seed);
          float grain=noise(vec2(uv.x*79.+wave*7.,uv.y*2.43));
          float fiber=noise(uv*vec2(340.,11.));
          float g= .48+.58*broad+.56*grain+.23*fiber;
          return mix(walnut,vec3(.092,.046,.031),seed*.56)*g;
        }
        vec3 books(vec2 p,float seed){
          // Bindings are sampled at the fragment, so sub-centimetre foil
          // marks can survive a cut without adding another solid per title.
          float row=floor((p.y-.165)/.34);
          float y=fract((p.y-.165)/.34);
          float ix=p.x*(12.+4.*hash(vec2(row,seed)))+row*.32;
          float u=fract(ix);
          float r=hash(vec2(floor(ix),row+seed));
          float v=hash(vec2(floor(ix)+.37,row));
          float h=.61+.36*v;
          vec3 leather=mix(vec3(.021,.093,.08),vec3(.145,.024,.013),smoothstep(.29,.34,r));
          if(r>.6)leather=mix(vec3(.061,.098,.151),vec3(.42,.217,.072),step(.735,r));
          if(r>.87)leather=vec3(.44,.342,.227);
          float ribs=rule(y/h-.16,.019)+rule(y/h-.22,.008)+rule(y/h-.81,.013)+rule(y/h-.89,.008);
          float stamp=rule(y/h-.61,.102)*rule(u-.5,.248);
          vec3 gild=mix(leather,brass*.89,sat(ribs+stamp*(.3+.37*band(y*16.,.23))));
          gild*=.64+.57*sin(u*3.14159)+.3*rule(u-.15,.032);
          float mask=smoothstep(.0,.08,u)*(1.-smoothstep(.95,1.,u))*(1.-smoothstep(h-.04,h,y));
          return mix(vec3(.023,.013,.011),gild*(.67+.55*v),mask);
        }
        void main(){
          vec3 n=normalize(N),v=normalize(cameraPosition-P);
          vec2 axis=F.yz,across=vec2(-axis.y,axis.x);
          vec2 local=vec2(dot(axis,P.xz),dot(across,P.xz));
          float id=floor(F.x+.5),seed=F.w;
          float vertical=1.-abs(n.y);
          float a=abs(dot(axis,n.xz))>.65?local.y:local.x;
          vec2 uv=abs(n.y)>.75?local:vec2(a,P.y);
          vec3 wood=timber(uv,fract(seed)),base=wood;
          vec3 emission=vec3(0.);
          float gloss=.09,grain=noise(uv*182.);
          float wallHeight=mod(P.y,3.15);
          vec3 paint=mix(vec3(.029,.136,.121),vec3(.044,.115,.149),step(.55,seed));
          if(seed>.81)paint=vec3(.215,.061,.042);
          if(id==2.){
            vec2 q=vec2(a*1.26,(wallHeight-.04)*1.08);
            float seam=max(band(q.x,.048),band(q.y,.052));
            base=wood*(.64+.3*seam+.22*max(band(q.x,.013),band(q.y,.01)));
            base+=brass*.35*(band(q.x-.069,.005)+band(q.x+.069,.005));
          }else if(id==3.){
            base=vec3(.82,.685,.482)*(.83+.12*grain+.14*noise(uv*3.));
          }else if(id==4.){
            base=books(uv,seed);
          }else if(id==5.){
            vec2 q=vec2(a*2.13,P.y*1.45);
            float grille=max(band(q.x,.031),band(q.y,.021));
            grille=max(grille,.66*max(band(q.x+.098,.007),band(q.y+.06,.008)));
            float tree=noise(uv*1.73)+.39*noise(uv*8.2)+.18*noise(uv*23.);
            float dap=smoothstep(.44,1.29,tree);
            vec3 sky=mix(vec3(.318,.718,.697),vec3(1.9,1.53,.96),sat(.24*wallHeight+.6*dap));
            emission=(1.-grille)*sky*(1.+dap)*(.87+.11*grain);
            base=mix(vec3(.42,.475,.469),vec3(.04,.021,.013),grille);
          }else if(id==6.||id==14.){
            base=brass*(.62+.48*grain);
            gloss=.74;
            if(id==14.){
              float fine=band(dot(P,vec3(1.02,1.2,.459))*13.,.025);
              base=mix(vec3(.32,.086,.021),brass,.44+.47*fine);
              emission=base*(.23+.42*fine);
            }
          }else if(id==7.){
            float bars=max(band(a*6.8,.04),band(P.y*8.,.009));
            emission=vec3(4.4,2.35,.63)*(1.-.88*bars);
            base=brass;
          }else if(id==8.){
            // Alternating direction wood blocks with fine brass expansion joints.
            vec2 q=local*1.12;
            bool along=mod(floor(q.x)+floor(q.y),2.)<1.;
            vec2 planks=along?q:q.yx;
            vec2 pl=planks*vec2(5.,1.);
            float tone=hash(floor(pl));
            base=timber(planks,tone)*(.75+tone*.75);
            base*=1.-.56*max(band(pl.x,.008),band(pl.y,.003));
            base+=brass*.34*max(band(q.x/3.,.002),band(q.y/3.,.002));
            gloss=.27;
          }else if(id==9.){
            vec2 p=local;
            float border=abs(p.x);
            vec2 q=vec2(p.x+p.y,p.x-p.y)*2.;
            float star=abs(fract(q.x)-.5)+abs(fract(q.y)-.5);
            float ornate=rule(star-.28,.022)+.45*rule(star-.44,.014);
            float stripe=rule(border-.51,.026)+rule(border-.58,.009)+rule(border-.46,.007);
            base=mix(vec3(.255,.029,.021),vec3(.754,.466,.173),sat(stripe+.46*ornate));
            base*=.71+.5*grain;gloss=.01;
          }else if(id==10.){
            base=vec3(.624,.526,.392)*(.89+.1*grain);
            vec2 q=local*.67;
            base=mix(base,wood,.78*max(band(q.x,.038),band(q.y,.049)));
            base+=brass*.58*max(band(q.x+.06,.006),band(q.y+.068,.006));
          }else if(id==11.){
            base=paint*(.92+.15*grain+.21*noise(uv*2.4));
            base+=brass*.46*max(band(a*1.3,.005),band(P.y*.4,.003));
          }else if(id==12.){
            base=vec3(.019,.16,.105)*(.81+.32*grain);
            gloss=.33;
          }else if(id==13.){
            base=vec3(.57,.485,.304)*(.85+.15*grain);
          }else if(id==15.)base=vec3(.018,.028,.03);

          vec3 sun=normalize(vec3(.78,1.,-.43));
          float diffuse=sat(dot(n,sun));
          vec2 pane=P.xz-P.y*vec2(.78,-.43);
          float outer=smoothstep(.07,.69,sin(pane.x*.89+pane.y*.43+2.4));
          float lattice=(1.-.75*band(pane.y*.8,.036))*(1.-.7*band(pane.x*1.33,.051));
          float leaves=noise(pane*.91)+.31*noise(pane*4.1);
          float beam=outer*lattice*(.52+.78*leaves);
          float slope=dot(n,normalize(vec3(-.8,.91,.54)));
          float pools=.5+.5*cos(.92*P.x+1.09*P.z);
          float horizon=exp(-.61*abs(P.y-2.58));
          vec3 ambient=vec3(.263,.296,.29)*(.93+.33*n.y+.34*slope);
          ambient+=vec3(.64,.286,.092)*(.48+pools*.52)*(.32+horizon);
          ambient+=vec3(.17,.31,.35)*(.6+.5*n.x)*(.32+sat(P.y*.16));
          vec3 light=ambient+vec3(1.82,1.29,.73)*beam*diffuse;
          float low=.67+.33*smoothstep(0.,.44,wallHeight);
          light*=mix(1.,low,vertical);
          vec3 reflected=reflect(-v,n);
          float spec=pow(sat(dot(reflected,sun)),17.)*(.42+beam);
          float edge=pow(1.-sat(dot(v,n)),3.);
          float leak=.5+.5*cos(P.x*1.24+P.z*.715);
          vec3 glint=vec3(.27,.396,.42)*(.47+.52*leak)+vec3(1.,.52,.22)*leak;
          vec3 col=base*light+emission+gloss*(glint*(.63*edge+.1)+spec*vec3(1.,.66,.26));
          col+=base*vec3(.95,.62,.35)*(.13*sat(dot(n,v))+.18*edge);
          float dist=distance(P,cameraPosition);
          float haze=smoothstep(2.7,19.,dist);
          col=mix(col,vec3(.215,.274,.281),.55*haze);
          col+=vec3(.26,.15,.07)*haze*leak;
          gl_FragColor=vec4(max(vec3(.002),col),1.);
        }`
    });
  }
  return {material};
})();
