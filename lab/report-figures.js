"use strict";
// The two sections below sample the same scalar field as the game. The 2-D
// contour line uses linear interpolation for clarity. Only the plates use GL.
const foldFigures=(()=>{
  const {step:H,levels:Y,bottom:B,Recipe,ramp}=Strata;
  const seed=0x2dc5af, top=B+(Y-1)*H, width=768,height=440;
  const X=i=>i*8, V=j=>height-j*8, zAt=i=>(48-i)*H, yAt=j=>B+j*H;
  const pt=(x,y)=>x.toFixed(2)+","+y.toFixed(2);
  const lerp=(a,b,t)=>a+(b-a)*t;
  const line=(a,b)=>`M${pt(...a)}L${pt(...b)}`;
  const circle=([x,y],r,color)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="white" stroke-width="2"/>`;
  const signed=n=>(n>0?"+":"")+n.toFixed(2);
  function slice(x,recipe){
    const paint=new Float32Array(Y);
    return Array.from({length:97},(_,i)=>{
      const col=new Float32Array(Y);
      recipe.column(x,zAt(i),col,paint,0);
      return col;
    });
  }

  // Join the clipped polygons in one path to avoid raster seams. Split
  // checkerboard cells into two pieces when two corners touch diagonally.
  function section(cols){
    let air="",edge="";
    for(let i=0;i<96;i++){
      const a=cols[i],b=cols[i+1];
      for(let j=0;j<Y-1;j++){
        const values=[a[j],b[j],b[j+1],a[j+1]];
        const mask=values.reduce((m,v,k)=>v>0?m|1<<k:m,0);
        if(!mask)continue;
        if(mask===15){
          const from=j;
          while(j+2<Y&&a[j+2]>0&&b[j+2]>0)j++;
          air+=`M${X(i)},${V(from)}h8V${V(j+1)}h-8Z`;
          continue;
        }
        const corners=[[X(i),V(j)],[X(i+1),V(j)],[X(i+1),V(j+1)],[X(i),V(j+1)]];
        for(const face of (mask===5||mask===10?[[0,1,2],[2,3,0]]:[[0,1,2,3]])){
          const polygon=[],cuts=[];
          face.forEach((k,u)=>{
            const l=face[(u+1)%face.length],v=values[k],w=values[l];
            if(v>0)polygon.push(corners[k]);
            if((v>0)!==(w>0)){
              const p=corners[k].map((n,d)=>lerp(n,corners[l][d],v/(v-w)));
              polygon.push(p);cuts.push(p);
            }
          });
          if(!cuts.length)continue;
          edge+=line(...cuts);
          air+="M"+polygon.map(p=>pt(...p)).join("L")+"Z";
        }
      }
    }
    return {air,edge};
  }
  function backdrop({air,edge},id){
    return `<defs>
      <linearGradient id="${id}-air" x2="0" y2="1"><stop stop-color="#e7faf8"/><stop offset="1" stop-color="#9ad8d8"/></linearGradient>
      <pattern id="${id}-grid" width="32" height="32" patternUnits="userSpaceOnUse" y="24">
        <path d="M32 0H0V32" stroke="#698c9f" stroke-opacity=".45" fill="none"/>
      </pattern>
    </defs>
    <rect width="768" height="440" fill="#163047"/>
    <path d="${air}" fill="url(#${id}-air)"/>
    <rect width="768" height="440" fill="url(#${id}-grid)"/>
    <path d="${edge}" stroke="#52cbbb" stroke-width="2.5" fill="none"/>`;
  }
  function crossings(col){
    const cuts=[];
    for(let j=0;j<Y-1;j++){
      const a=col[j],b=col[j+1];
      if((a>0)!==(b>0))cuts.push(j+a/(a-b));
    }
    return cuts;
  }
  function profile(svg,output){
    const cols=slice(5,new Recipe(seed,true));
    svg.innerHTML=backdrop(section(cols),"profile-map")+'<g></g>';
    return i=>{
      const cuts=crossings(cols[i]),x=X(i);
      const labels=[];
      let body=`<path d="M${x} 0V440" stroke="#ffad52" stroke-width="3" stroke-dasharray="5 5"/>`;
      for(let k=0;k<cuts.length;k+=2){
        const lo=cuts[k],hi=cuts[k+1];
        body+=`<path d="M${x} ${V(lo)}V${V(hi)}" stroke="#d55a1f" stroke-width="6"/>`;
        labels.push(`${yAt(lo).toFixed(2)} ~ ${yAt(hi).toFixed(2)} m`);
      }
      svg.lastElementChild.innerHTML=body+cuts.map(j=>circle([x,V(j)],5,"#b43f0f")).join("");
      output.textContent=`穿过 ${cuts.length} 次边界，${labels.length} 段空气${labels.length?"　"+labels.join("　"):""}`;
      svg.setAttribute("aria-label",`竖剖面，z = ${zAt(i)} 米。${output.textContent}`);
    };
  }

  // Small worked Surface Nets cell. Bits of the vertex index encode x,y,z.
  function cell(b){
    const values=[-.2,b,.7,.52,-.6,-.35,.19,.42];
    const points=values.map((_,i)=>[41+(i&1)*142+(i>>2)*94,180+(i&1)*45-((i>>1)&1)*105-(i>>2)*47]);
    const cuts=[];
    let edges="",active="";
    points.forEach(([x,y],i)=>{
      for(const axis of [1,2,4]){
        if(i&axis)continue;
        const j=i|axis,a=values[i],v=values[j],p=points[j];
        const path=line([x,y],p);
        if(i===0&&j===1)active=path;else edges+=path;
        if((a>0)!==(v>0))cuts.push([lerp(x,p[0],a/(a-v)),lerp(y,p[1],a/(a-v))]);
      }
    });
    const mid=[0,1].map(d=>cuts.reduce((sum,p)=>sum+p[d],0)/cuts.length);
    const svg=`<path d="${edges}" stroke="#93aab7" stroke-width="1.6" fill="none"/>
      <path d="${active}" stroke="#d8642d" stroke-width="4"/>
      <path d="${cuts.map(p=>line(p,mid)).join("")}" stroke="#057b72" stroke-width="1.8" stroke-dasharray="4 3"/>
      ${points.map((p,i)=>circle(p,6.5,values[i]>0?"#108574":"#203850")).join("")}
      ${cuts.map(p=>circle(p,5.4,"#e57931")).join("")}${circle(mid,8.5,"#325be4")}
      <g fill="#243b53" font-size="15" font-weight="600"><text x="42" y="208" text-anchor="middle">A −0.20</text>
      <text x="183" y="252" text-anchor="middle">B ${signed(b)}</text></g>`;
    return {svg,cuts,mid,t:b>0 ? .2/(.2+b) : null};
  }
  function quad(){
    const corners=[[78,70],[202,47],[245,175],[115,161]];
    return `<rect x="60" y="16" width="200" height="200" fill="#f6f9fc" stroke="#bdcdd9"/>
      <path d="M78 70L202 47 115 161Z" fill="#bce8df"/>
      <path d="M202 47L245 175 115 161Z" fill="#97bafc"/>
      <path d="M60 116H260M160 16V216" stroke="#849eae" stroke-dasharray="5 4"/>
      <path d="M78 70L202 47 245 175 115 161Z" stroke="#305085" fill="none" stroke-width="2"/>
      <path d="M202 47L115 161" stroke="#305dea" stroke-width="3"/>
      ${corners.map(p=>circle(p,7,"#325be4")).join("")}
      ${circle([160,116],5.5,"#e57931")}
      <text x="154" y="244" text-anchor="middle" fill="#32506a" font-size="15">4 个相邻单元 · 2 个三角面</text>`;
  }

  // Restrict the camera's 6 planes to x=0. Distances use the original
  // 3-D unit normals, including their x component in the footprint bound.
  const eye=1.62-.0850933944,rad=Math.PI/180;
  function planes(degrees){
    const a=degrees*rad,f=Math.cos(a),u=Math.sin(a);
    const half=33*rad,side=Math.atan(Math.tan(half)*16/9);
    function plane(x,up,forward,d=0){
      const y=up*f+forward*u,depth=forward*f-up*u;
      const ax=Math.abs(x),ay=Math.abs(y),az=Math.abs(depth);
      const margin=H*(2*(ax+ay+az)-Math.min(ax,ay,az))+.085;
      return [depth,y,d+margin];
    }
    return [plane(0,0,1,-.04),plane(0,0,-1,26),
      ...[-1,1].flatMap(s=>[plane(0,s*Math.cos(half),Math.sin(half)),
        plane(s*Math.cos(side),0,Math.sin(side))])];
  }
  function outside(guard,depth,dy){
    let distance=0;
    for(const [a,b,c] of guard)distance=Math.max(distance,-a*depth-b*dy-c);
    return distance;
  }
  function brush(original,goal,degrees,previous,force){
    const guard=planes(degrees),prior=previous?planes(38):guard;
    let dots="",writes=0,flips=0;
    const cols=original.map((col,i)=>{
      const z=zAt(i);
      return col.map((v,j)=>{
        if(j===0||j===Y-1)return v;
        const y=yAt(j),dy=y-eye;
        const away=Math.max(Math.abs(z)-1.16,dy-1.04,-dy-2.43);
        const fraction=1-(z/9)**2-((y-3.75)/8.25)**2;
        if(away<=0||fraction<=0)return v;
        const distance=Math.min(outside(guard,-z,dy),outside(prior,-z,dy));
        const w=ramp(fraction*1.68)*ramp(distance*.83)*ramp(away/.99)*force;
        if(w<.001)return v;
        writes++;
        const next=Math.fround(lerp(v,goal[i][j],w));
        if((v>0)!==(next>0))flips++;
        dots+=`M${X(i)} ${V(j)}h.01`;
        return next;
      });
    });
    return {cols,writes,flips,dots};
  }
  function guardDemo(svg,output){
    const old=slice(0,new Recipe(seed,true)),base=section(old);
    const goal=slice(0,new Recipe((Strata.random(seed)()*2**32)>>>0));
    const px=width/2,py=(top-eye)*32;
    function cone(pitch){
      const ray=t=>pt(px+780*Math.cos(t*rad),py-780*Math.sin(t*rad));
      return `M${ray(pitch-33)}L${pt(px,py)}L${ray(pitch+33)}`;
    }
    return (degrees,previous,force)=>{
      const {cols,writes,flips,dots}=brush(old,goal,degrees,previous,force);
      svg.innerHTML=backdrop(section(cols),"guard-map")+
        `<path d="${base.edge}" fill="none" stroke="#f09f4b" stroke-width="2.6" stroke-dasharray="8 5"/>
        <path d="${dots}" stroke="#ee8337" stroke-width="3.1" stroke-linecap="round"/>
        ${previous?`<path d="${cone(38)}" fill="#ad8cff" fill-opacity=".27" stroke="#8960ed" stroke-width="3.5" stroke-dasharray="9 6"/>`:""}
        <path d="${cone(degrees)}" fill="#4584ff" fill-opacity=".32" stroke="#3264ea" stroke-width="3.5"/>
        <rect x="${px-1.16*32}" y="${py-1.04*32}" width="${2*1.16*32}" height="${3.47*32}" fill="#40b599" fill-opacity=".23" stroke="#17987b" stroke-width="3"/>
        <path d="M384 ${py}v51" stroke="#142e47" stroke-width="9" stroke-linecap="round"/>
        ${circle([px,py],8,"#214ff2")}`;
      output.textContent=`这一笔写入 ${writes} 个采样点，其中 ${flips} 个在空气与实体之间切换。`;
      svg.setAttribute("aria-label",`视锥剖面，俯仰角 ${degrees} 度。${output.textContent}`);
    };
  }
  return {profile,cell,quad,guardDemo,slice,section,crossings,brush,planes,outside,zAt};
})();

