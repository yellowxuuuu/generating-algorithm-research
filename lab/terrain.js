"use strict";
(() => {
  // Interpolate four seeded lattice values, then layer finer grids.
  const N=48, smooth=t=>t*t*(3-2*t);
  function valueNoise(seed) {
    const r=random(seed), table=seq(256*256,()=>r()*2-1);
    const get=(x,y)=>table[(x&255)+(y&255)*256];
    return (x,y)=>{
      const u=Math.floor(x),v=Math.floor(y),a=smooth(x-u),b=smooth(y-v);
      return lerp(lerp(get(u,v),get(u+1,v),a),lerp(get(u,v+1),get(u+1,v+1),a),b);
    };
  }
  function makeField(p) {
    const noise=valueNoise(p.seed),r=random(p.seed+938);
    return seq(N*N,i=>{
      const x=i%N,y=Math.floor(i/N),u=(x+.5)/N,v=(y+.5)/N;
      const a=u*p.freq+1.8,b=v*p.freq+3.1;
      let value=0;
      for (let j=0;j<4;j++)value+=noise(a*2**j,b*2**j)*.53**j;
      const radius=Math.hypot((u-.49)*1.9,(v-.5)*2.04);
      const ridge=Math.exp(-((u-.43)**2*14+(v-.42)**2*17));
      const raw= .49-radius*.73+.53*ridge+.32*value;
      const h=clamp(Math.round(4.2+raw*p.height),0,23);
      return {x,y,h,value,flora:r(),size:r(),tone:r(),glint:r()};
    });
  }
  function shade(rgb,f) {return "rgb("+rgb.map(v=>clamp(Math.round(v*f),0,255)).join(",")+")";}
  const colors = [[241,214,143],[150,199,88],[103,179,83],[73,155,82],[137,154,154],[161,168,172],[248,252,253]];
  const kind=(h,sea)=>h<=sea+1?0:h>=16?6:h>=14?5:h>=12?4:h>=10?3:h>=8?2:1;
  function project(c,view,s,origin,angle,tilt) {
    const ux=Math.cos(angle)*s,uy=Math.sin(angle)*s,vy=Math.cos(angle)*s,vx=-Math.sin(angle)*s;
    const zScale=s*Math.sqrt(1-tilt*tilt)*.85;
    const P=(x,y,z)=>[origin[0]+ux*x+vx*y,origin[1]+(uy*x+vy*y)*tilt-z*zScale];
    const sx=uy>=0?1:-1,sy=vy>=0?1:-1;
    function box(x,y,z,w,d,height,top,left,right,lowerX=z,lowerY=z) {
      const x1=x-w*sx/2,x2=x+w*sx/2,y1=y-d*sy/2,y2=y+d*sy/2;
      const a=P(x1,y1,height),b=P(x2,y1,height),e=P(x2,y2,height),f=P(x1,y2,height);
      if(lowerX<height)poly(c,[b,e,P(x2,y2,lowerX),P(x2,y1,lowerX)],right,right);
      if(lowerY<height)poly(c,[e,f,P(x1,y2,lowerY),P(x2,y2,lowerY)],left,left);
      poly(c,[a,b,e,f],top,top);
    }
    return {P,box,sx,sy,depth:(x,y)=>x*uy+y*vy};
  }
  function fir(c,x,y,z,size,P,s) {
    const [a,b]=P(x,y,z),h=s*size;
    c.save();c.translate(a,b);c.scale(h,h);
    c.fillStyle="#17372e45";c.beginPath();c.ellipse(.27,0,.49,.155,-.1,0,Math.PI*2);c.fill();
    rect(c,-.069,-.46,.14,.51,"#755037");
    for(let j=0;j<3;j++) {
      const w=.46-j*.082, y=-.29-j*.39;
      const tip=[0,y-.87], mid=[.06,y+.12];
      poly(c,[[-w,y],mid,tip],["#15624e","#1e7956","#31915a"][j]);
      poly(c,[[w,y-.04],mid,tip],["#14483f","#155b45","#176f49"][j]);
      poly(c,[[-w,y],[-w*.65,y-.03],tip],["#2c8155","#44995a","#72b967"][j]);
    }
    c.restore();
  }
  function cloud(c,x,y,s) {
    const {box}=project(c,null,s,[x,y],.65,.42);
    const a="#ffffff",b="#ecf4ff",d="#d7e8f7";
    box(0,0,0,5,2,.94,a,b,d);box(-.4,0,.9,2.7,1.9,2.05,a,b,d);
    box(-1.4,1,0,2,1.6,1.17,a,b,d);box(1.1,1,0,2.25,1.5,.68,a,b,d);
  }
  function build(p) {
    const field=makeField(p);
    const land=field.filter(d=>d.h>p.sea).length;
    const pct=Math.round(land/field.length*100);
    const steps=[
      ["铺开网格","把地面分成 48 × 48 格。每一格都有自己的坐标，先让它们一样高。"],
      ["生成平滑噪声","在稀疏的格点上抽数，格点之间平滑过渡。亮处偏高，暗处偏低。"],
      ["叠加细节","再叠三层更细的噪声，每层影响越来越小。让边缘逐渐降低，形成岛屿轮廓。"],
      ["抬升地形","把数值换成方块高度。拉大地形起伏，同一处山峰与山脚的高差也会放大。"],
      ["海水与植被","低于或齐平海平面的格子变成水面，高处依次出现沙滩、草地、岩石和积雪。陆地占 "+pct+"%。"]
    ];
    const low=valueNoise(p.seed);
    const tiles=field.map(d=>({...d,x0:d.x-(N-1)/2,y0:d.y-(N-1)/2,
      base:low((d.x+.5)/N*p.freq+1.8,(d.y+.5)/N*p.freq+3.1)}));
    let order,previousAngle,screen;
    const probe={
      w:N,h:N,
      pos:k=>screen.point(tiles[k]),
      pick(x,y){
        const {point,scale,angle,tilt,plane}=screen;
        let best=null,distance=2.5*scale;
        for(let j=order.length-1;j>=0;j--){
          const d=order[j],[u,v]=point(d),dx=x-u,dy=(y-v)/(plane?1:tilt);
          const a=plane?dx:dx*Math.cos(angle)+dy*Math.sin(angle);
          const b=plane?dy:dy*Math.cos(angle)-dx*Math.sin(angle);
          if(Math.max(Math.abs(a),Math.abs(b))<=.51*scale)return d.y*N+d.x;
          const dist=Math.hypot(x-u,y-v);
          if(!plane&&dist<distance){best=d.y*N+d.x;distance=dist;}
        }
        return best;
      },
      describe(k,i){
        const d=tiles[k],name="第 "+(d.y+1)+" 行 "+(d.x+1)+" 列";
        if(i===0)return [name,"网格里每一个位置都有固定的行号和列号。点下一步，看看这里抽到了什么值。"];
        if(i===1)return [name,"这里的基础噪声为 "+d.base.toFixed(2)+"。对比周围几格，它们的值通常很接近。"];
        if(i<4)return [name,"四层噪声叠加得到 "+d.value.toFixed(2)+"，加上中央隆起与边缘衰减，最终高度为 "+d.h+" 格。"];
        const surface=d.h<=p.sea?"水面":["沙滩","草地","草地","草地","岩石","岩石","积雪"][kind(d.h,p.sea)];
        const gap=d.h-p.sea;
        return [name+" · "+surface,"地面高度 "+d.h+" 格，"+(gap===0?"刚好与海平面齐平，本例将它算作水域。":"比海平面"+(gap>0?"高 ":"低 ")+Math.abs(gap)+" 格。试着调节海平面，观察同一个位置。")];
      }
    };
    function draw(c,i,t,view) {
      const {w,h,angle,tilt,zoom,mode}=view;
      const progress=i+t;
      const layer=clamp(progress-1,0,1),lift=clamp(progress-2,0,1),wet=clamp(progress-3,0,1);
      const plane=mode===1;
      const scale=plane?Math.min(w*.8,h*.83)/N*zoom:Math.min(w*.84/(N*1.39),h*.86/(N*.68+6))*zoom;
      const radius=scale*N;
      const cy=h*.5+scale*(1.55+lift*1.95);
      const {P,box,sx,sy,depth}=project(c,view,scale,[w/2,cy],angle,tilt);
      if(previousAngle!==angle) {
        order=tiles.slice().sort((a,b)=>depth(a.x-b.x,a.y-b.y));previousAngle=angle;
      }
      if(!plane) {
        const edge=N/2;
        const plate=[P(-edge,-edge,-.4),P(edge,-edge,-.4),P(edge,edge,-.4),P(-edge,edge,-.4)];
        c.save();
        c.shadowColor="#49789e55";c.shadowOffsetY=scale*1.4;c.shadowBlur=scale*2.5;
        poly(c,plate,"#6192ba");c.restore();
        if(progress>=3.8) {
          c.save();c.globalAlpha=clamp((progress-3.8)*5,0,1);
          cloud(c,w*.18,h*.284,scale*1.45);cloud(c,w*.80,h*.185,scale*1.15);
          cloud(c,w*.897,h*.312,scale*.75);
          c.restore();
        }
      }
      const sea=p.sea*wet;
      const heights=tiles.map(d=>Math.max(1+lift*(d.h-1),sea));
      screen={scale,angle,tilt,plane,point:d=>plane?[w/2+d.x0*scale,h/2+d.y0*scale]:P(d.x0,d.y0,heights[d.x+d.y*N])};
      const height=(x,y)=>x<0||y<0||x>=N||y>=N?-.5:heights[x+y*N];
      for(const tile of order) {
        const {x,y,x0,y0,h:z,tone,glint,base,flora,size}=tile;
        const top=height(x,y),lx=height(x+sx,y),ly=height(x,y+sy);
        const isSea=wet>0&&top<=sea;
        const zone=kind(z,p.sea);
        const g=clamp(lerp(.5+base*.43,z/19,layer),0,1);
        let color;
        if(progress<3||plane) {
          const light=lerp(.76,g,clamp(progress,0,1));
          color=shade([56+191*light,88+159*light,137+115*light],1);
        } else if(isSea) {
          const deep=sea-z;
          const rgb=deep<.75?[74,207,206]:deep<1.75?[55,194,213]:deep<2.75?[39,174,215]:deep<3.75?[39,157,215]:[42,143,209];
          color=shade(rgb,.977+.05*tone);
        } else {
          const occlusion=clamp((height(x-1,y)-top)*.04+(height(x,y-1)-top)*.04,0,.17);
          color=shade(colors[zone],.956+.082*tone-occlusion);
        }
        if(plane) {
          const x1=w/2+(x-N/2)*scale,y1=h/2+(y-N/2)*scale;
          c.fillStyle=color;c.fillRect(x1,y1,scale+.35,scale+.35);
          if(i===0){c.strokeStyle="#9db4d9";c.lineWidth=.7;c.strokeRect(x1,y1,scale,scale);}
          if(i===4&&z<=p.sea){c.fillStyle="#2789ea91";c.fillRect(x1,y1,scale+.3,scale+.3);}
          continue;
        }
        if(isSea) {
          const baseZ=Math.max(0,sea-1);
          if(lx<baseZ||ly<baseZ)box(x0,y0,-.5,1,1,baseZ,"#2389c7","#237ebd","#1f66af",lx,ly);
          box(x0,y0,baseZ,1,1,top,color,"#2995cc","#227cbe",Math.max(lx,baseZ),Math.max(ly,baseZ));
          if(glint>.928) {
            const [u,v]=P(x0,y0,top+.04);
            line(c,[[u-scale*.24,v],[u+scale*.26,v]],"#b8f7f7bb",Math.max(1,scale*.119));
          }
          if(sea-z<1.2)for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]) {
            if(height(x+dx,y+dy)>sea)line(c,[P(x0+.47*dx-.44*dy,y0+.47*dy-.44*dx,top+.02),
              P(x0+.47*dx+.44*dy,y0+.47*dy+.44*dx,top+.02)],"#bfefda",scale*.14);
          }
        } else if(progress<3) {
          box(x0,y0,0,1,1,top,color,"#829dc3","#6584ae",lx,ly);
          if(i===0) {
            line(c,[P(x0-.5,y0-.5,top),P(x0+.5,y0-.5,top),P(x0+.5,y0+.5,top)],"#9eb5d5",.6);
          }
        } else {
          const lip=top-.75;
          const rock=zone>=4;
          if(lx<lip||ly<lip)box(x0,y0,0,1,1,lip,"#97816a",rock?"#879193":"#b58c5b",rock?"#616f7f":"#845f46",lx,ly);
          box(x0,y0,lip,1,1,top,color,shade(colors[zone],.81),shade(colors[zone],.64),Math.max(lip,lx),Math.max(lip,ly));
          if(wet>.8&&zone>0&&zone<4&&flora<.205&&z>p.sea+1)
            fir(c,x0,y0,top,(.73+size*.64)*clamp((wet-.8)*5,0,1),P,scale);
          if(wet>.95&&zone===0&&flora<.07)box(x0,y0,top,.5,.45,top+.35,"#e6dcc5","#c4b9a8","#938b82");
        }
      }
      if(plane) {
        const cx=w/2+radius/2+17,grad=c.createLinearGradient(0,h*.34,0,h*.66);
        grad.addColorStop(0,"#f7fbff");grad.addColorStop(1,"#385889");
        rect(c,cx,h*.34,11,h*.32,grad,4);label(c,"高",cx+5,h*.34-16,slate,15);label(c,"低",cx+5,h*.66+16,slate,15);
      }
    }
    return {count:5,draw,explain:i=>steps[i],duration:2700,interpolate:true,land,field,probe};
  }
  define({
    id:"noise",chapter:1,name:"噪声地形生成",en:"Value Noise",aliases:"岛屿 山脉 高度图 地貌 噪声场",
    question:"怎样让随机生成的地形拥有连绵的山脉和自然的海岸线？",
    fields:[seedField(2024),range("freq","噪声频率",1,9,5.2,"一张地图横跨多少个基础噪声格。频率越高，山谷和丘陵越密。","",.1),
      range("height","地形起伏",3,22,14,"把同一份高低差放大或缩小，数值代表高度的缩放量。"," 格"),
      range("sea","海平面",1,13,5,"海水会覆盖高度小于或等于这个数值的格子。"," 格")],
    hint:"点选一块海滩，再升高海平面。观察这格陆地何时会被水淹没。", views:[["box","立体地形"],["grid","高度图"]],
    theory:[
      ["相邻的高度为什么要接近？","每一格都独立抽高度，相邻两格可能相差十几层，地面就会长出许多尖刺。值噪声先给少量格点抽数，再按距离混合四个角的值，让附近的位置得到相近的高度。"],
      ["一座岛怎样长出来？","先用低频噪声定出山脊，再叠加影响更小的高频噪声，刻出细碎的坡面。这个例子还抬高了中央山脊、压低了地图边缘。切换到高度图，越亮的位置越高。"],
      ["哪些问题需要再检查？","海平面只决定哪里露出水面。要把岛用作关卡，还要检查起点到终点是否有路，角色能不能爬上每一级台阶。"]
    ],
    code:["给每个基础格点分配可复现的随机值","遍历地图中的每个位置 (x, y)","    插值混合周围四个格点的值","    叠加 4 层噪声，每层频率翻倍、权重乘 0.53","    高度 = 取整(4.2 + 起伏 × (噪声贡献 + 中心隆起 − 边缘衰减))","    按高度划分海水、沙滩、草坡与雪峰"],
    quiz:["保持种子、频率和起伏不变，只抬高海平面，哪一项会保持原样？",["露出水面的面积","每个格子的原始地面高度","海岸线的位置"],1,"海水覆盖的是已经算好的地面。切到高度图，蓝色区域会扩大，山峰的位置和高度会保留。"],
    build
  });
})();
