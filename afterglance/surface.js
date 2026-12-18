// Surface nets on a rolling volume. Tiles are GPU upload ranges only;
// both the samples and the dual vertices extend through all tile borders.
const Manifold=(()=>{
  const T=THREE;
  const {step:H,levels:Y,bottom:B,Recipe,random,ramp}=Strata;
  const {sqrt,min,max,abs,floor,ceil,sin,cos,imul}=Math;
  const D=16, tiles=14, N=D*tiles, W=N+5, X=Y, Z=W*X;
  const offset=(x,z)=>(z+2)*Z+(x+2)*X;
  const S=D+1, row=S*Y, count=S*row;
  const lookup=new Uint16Array(count),vtx=new Float32Array(count*7);
  const faces=new Uint16Array(count*18);
  const wave=Float32Array.from({length:1024},(_,i)=>sin(i*Math.PI/512));

  // Every mixed cell contributes one vertex from its interpolated sign
  // crossings. Relax the centroid tangentially within that cell, so even
  // a planar patch has irregular triangles. All inputs are shared across
  // upload seams; changing a different cell cannot perturb this vertex.
  function triangulate(world,tile){
    const x0=tile.x*D,z0=tile.z*D;
    const f=world.field,m=world.matter;
    let vertices=0,indices=0;
    function quad(i,u,v,plus){
      const a=lookup[i],b=lookup[i-u],c=lookup[i-u-v],d=lookup[i-v];
      const A=a*7,B=b*7,C=c*7,E=d*7;
      const ac=(vtx[A]-vtx[C])**2+(vtx[A+1]-vtx[C+1])**2+(vtx[A+2]-vtx[C+2])**2;
      const bd=(vtx[B]-vtx[E])**2+(vtx[B+1]-vtx[E+1])**2+(vtx[B+2]-vtx[E+2])**2;
      const p=plus?b:d,q=plus?d:b;
      if(ac<=bd){
        faces[indices++]=a;faces[indices++]=p;faces[indices++]=c;
        faces[indices++]=a;faces[indices++]=c;faces[indices++]=q;
      }else{
        faces[indices++]=p;faces[indices++]=c;faces[indices++]=q;
        faces[indices++]=p;faces[indices++]=q;faces[indices++]=a;
      }
    }
    for(let z=z0-1;z<z0+D;z++)for(let x=x0-1;x<x0+D;x++){
      let k=offset(x,z),i=(z-z0+1)*row+(x-x0+1)*Y;
      for(let j=0;j<Y-1;j++,i++,k++){
        const a=f[k],b=f[k+X],c=f[k+1],d=f[k+X+1];
        const e=f[k+Z],g=f[k+Z+X],l=f[k+Z+1],r=f[k+Z+X+1];
        const sign=a>0;
        if(sign===(b>0)&&sign===(c>0)&&sign===(d>0)&&sign===(e>0)&&
           sign===(g>0)&&sign===(l>0)&&sign===(r>0))continue;
        let sx=0,sy=0,sz=0,n=0;
        if(sign!==(b>0)){sx+=a/(a-b);n++;}
        if((c>0)!==(d>0)){sx+=c/(c-d);sy++;n++;}
        if((e>0)!==(g>0)){sx+=e/(e-g);sz++;n++;}
        if((l>0)!==(r>0)){sx+=l/(l-r);sz++;sy++;n++;}
        if(sign!==(c>0)){sy+=a/(a-c);n++;}
        if((b>0)!==(d>0)){sy+=b/(b-d);sx++;n++;}
        if((e>0)!==(l>0)){sy+=e/(e-l);sz++;n++;}
        if((g>0)!==(r>0)){sy+=g/(g-r);sz++;sx++;n++;}
        if(sign!==(e>0)){sz+=a/(a-e);n++;}
        if((b>0)!==(g>0)){sz+=b/(b-g);sx++;n++;}
        if((c>0)!==(l>0)){sz+=c/(c-l);sy++;n++;}
        if((d>0)!==(r>0)){sz+=d/(d-r);sx++;sy++;n++;}
        const dx=b+d+g+r-a-c-e-l,dy=c+d+l+r-a-b-e-g,dz=e+g+l+r-a-b-c-d;
        const scale=1/sqrt(dx*dx+dy*dy+dz*dz+1e-16);
        const paint=(m[k]+m[k+X]+m[k+1]+m[k+X+1]+m[k+Z]+m[k+Z+X]+m[k+Z+1]+m[k+Z+X+1])*.125;
        let bits=imul(world.ox+x,73856093)^imul(world.oz+z,19349663)^imul(j,83492791);
        bits=imul(bits^(bits>>>16),0x45d9f3b);
        bits^=bits>>>16;
        const theta=(paint*1024)|0,cs=wave[(theta+256)&1023],sn=wave[theta&1023];
        const u=(bits&1023)/2046-.25,w=((bits>>>10)&1023)/2046-.25;
        const tx=u*cs-w*sn,tz=u*sn+w*cs,ty=((bits>>>20)&1023)/2046-.25;
        const dot=(tx*dx+ty*dy+tz*dz)*scale*scale;
        sx/=n;sy/=n;sz/=n;
        // Stay strictly in the cell, even at arbitrarily small crossings.
        // The projected jitter has length at most sqrt(3)/4.
        sx+=2.24*sx*(1-sx)*(tx-dx*dot);
        sy+=2.24*sy*(1-sy)*(ty-dy*dot);
        sz+=2.24*sz*(1-sz)*(tz-dz*dot);
        let t=vertices*7;
        vtx[t++]=(world.ox+x+sx)*H;
        vtx[t++]=B+(j+sy)*H;
        vtx[t++]=(world.oz+z+sz)*H;
        vtx[t++]=dx*scale;vtx[t++]=dy*scale;vtx[t++]=dz*scale;
        vtx[t]=paint;
        lookup[i]=vertices++;
        if(x<x0||z<z0||j===0)continue;
        if(sign!==(b>0))quad(i,1,row,!sign);
        if(sign!==(c>0))quad(i,row,Y,!sign);
        if(sign!==(e>0))quad(i,Y,1,!sign);
      }
    }
    tile.commit(vertices,indices);
  }

  class Tile {
    constructor(x,z,scene,material){
      this.x=x;this.z=z;
      this.mesh=new T.Mesh(new T.BufferGeometry(),material);
      this.mesh.matrixAutoUpdate=false;
      scene.add(this.mesh);
    }
    commit(n,size){
      if(!this.points||this.points.count<n||this.index.count<size){
        const g=new T.BufferGeometry();
        this.mesh.geometry.dispose();this.mesh.geometry=g;
        const cap=2**ceil(Math.log2(max(128,n)));
        const points=this.points=new T.InterleavedBuffer(new Float32Array(cap*7),7).setUsage(T.DynamicDrawUsage);
        g.setAttribute('position',new T.InterleavedBufferAttribute(points,3,0));
        g.setAttribute('normal',new T.InterleavedBufferAttribute(points,3,3));
        g.setAttribute('pigment',new T.InterleavedBufferAttribute(points,1,6));
        this.index=new T.BufferAttribute(new Uint16Array(max(size,cap*9)),1).setUsage(T.DynamicDrawUsage);
        g.setIndex(this.index);
        g.boundingSphere=new T.Sphere();
      }
      this.points.array.set(vtx.subarray(0,n*7));
      this.index.array.set(faces.subarray(0,size));
      for(const [buf,length] of [[this.points,n*7],[this.index,size]]){
        buf.clearUpdateRanges();buf.addUpdateRange(0,length);buf.needsUpdate=true;
      }
      const g=this.mesh.geometry;
      g.setDrawRange(0,size);
      this.vertices=n;
      const bounds=g.boundingSphere;
      if(n){
        bounds.center.set(this.points.array[0]+D*H/2,3.9,this.points.array[2]+D*H/2);
        bounds.radius=10;
      }
    }
  }

  // Distance to each frustum half-space minus the full footprint of the
  // affected triangles. A changed sample influences 8 dual vertices and
  // all triangles incident on them. Relative to that sample a triangle is
  // within 2 steps on two axes and 1 on the third, in both old & new meshes.
  function guard(camera){
    camera.updateMatrixWorld();
    const clip=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    return new T.Frustum().setFromProjectionMatrix(clip).planes.map(p=>{
      const {x,y,z}=p.normal;
      const extent=H*(2*(abs(x)+abs(y)+abs(z))-min(abs(x),abs(y),abs(z)));
      return [x,y,z,p.constant+extent+.085];
    });
  }
  function outside(planes,x,y,z){
    let distance=0;
    for(let i=0;i<6;i++){
      const p=planes[i],d=p[0]*x+p[1]*y+p[2]*z+p[3];
      if(d<distance)distance=d;
    }
    return -distance;
  }

  class World {
    constructor(scene,seed=(Math.random()*4294967296)>>>0){
      this.random=random(seed);
      this.ox=this.oz=-N/2;
      this.field=new Float32Array(W*W*Y);
      this.matter=new Float32Array(this.field.length);
      this.sample=new Float32Array(Y);
      this.color=new Float32Array(Y);
      this.age=0;this.turn=0;this.cooldown=0;
      this.changed=0;
      this.recipe=new Recipe(seed,true);
      this.material=Stone.material();
      this.tiles=[];
      for(let z=-2;z<=N+2;z++)for(let x=-2;x<=N+2;x++)
        this.recipe.column((this.ox+x)*H,(this.oz+z)*H,this.field,this.matter,offset(x,z));
      for(let z=0;z<tiles;z++)for(let x=0;x<tiles;x++){
        const tile=new Tile(x,z,scene,this.material);
        this.tiles.push(tile);triangulate(this,tile);
      }
      this.ground=this.foot(0,0,0,1.35);
      this.nextRecipe();
    }

    nextRecipe(){
      this.recipe=new Recipe((this.random()*4294967296)>>>0);
      this.duration=2.7+this.random()*1.36;
      this.age=0;
    }
    // Shift the rolling buffers by complete upload ranges. Coordinates remain
    // absolute. Newly appended samples are already beyond the opaque haze.
    stream(pos){
      const dx=Math.trunc((pos.x/H-this.ox-N/2)/D)*D;
      const dz=Math.trunc((pos.z/H-this.oz-N/2)/D)*D;
      if(!dx&&!dz)return;
      this.ox+=dx;this.oz+=dz;
      const delta=dz*Z+dx*X;
      for(const data of [this.field,this.matter])
        data.copyWithin(max(0,-delta),max(0,delta),data.length+min(0,delta));
      for(let z=-2;z<=N+2;z++)for(let x=-2;x<=N+2;x++){
        if(z+dz>=-2&&z+dz<=N+2&&x+dx>=-2&&x+dx<=N+2)continue;
        const fromX=max(-2-dx,min(N+2-dx,x)),fromZ=max(-2-dz,min(N+2-dz,z));
        const root=offset(fromX,fromZ),target=offset(x,z);
        this.recipe.column((this.ox+x)*H,(this.oz+z)*H,this.field,this.matter,target);
        // Continue the old section along the new strip, then ease it into the
        // new volume. A recipe change cannot leave a straight streaming wall.
        const blend=ramp(Math.hypot(x-fromX,z-fromZ)/D);
        for(let i=0;i<Y;i++){
          this.field[target+i]=this.field[root+i]*(1-blend)+this.field[target+i]*blend;
          this.matter[target+i]=this.matter[root+i]*(1-blend)+this.matter[target+i]*blend;
        }
      }
      const old=this.tiles.slice();
      for(const tile of old){
        let x=tile.x-dx/D,z=tile.z-dz/D;
        const fresh=x<0||z<0||x>=tiles||z>=tiles;
        tile.x=(x+tiles)%tiles;tile.z=(z+tiles)%tiles;
        this.tiles[tile.x+tile.z*tiles]=tile;
        if(fresh)triangulate(this,tile);
      }
    }

    // Continuous overlapping strokes of a new volumetric hypothesis. The
    // guard operates at every height, even if only the upper half of a wall
    // or the underside of a single ridge is still visible.
    stroke(pos,cx,cy,cz,radius,ry,force){
      const minX=max(-1,ceil((cx-radius)/H)-this.ox),maxX=min(N,floor((cx+radius)/H)-this.ox);
      const minZ=max(-1,ceil((cz-radius)/H)-this.oz),maxZ=min(N,floor((cz+radius)/H)-this.oz);
      const j0=max(1,ceil((cy-ry-B)/H)),j1=min(Y-2,floor((cy+ry-B)/H));
      let ax=N,az=N,bx=-2,bz=-2;
      for(let iz=minZ;iz<=maxZ;iz++)for(let ix=minX;ix<=maxX;ix++){
        const x=(ix+this.ox)*H,z=(iz+this.oz)*H;
        const radial=((x-cx)**2+(z-cz)**2)/(radius*radius);
        if(radial>=1)continue;
        const r=sqrt((x-pos.x)**2+(z-pos.z)**2);
        const k=offset(ix,iz);
        let written=false;
        for(let j=j0;j<=j1;j++){
          const y=B+j*H;
          const fraction=1-radial-((y-cy)/ry)**2;
          if(fraction<=0)continue;
          const distance=min(outside(this.current,x,y,z),outside(this.previous,x,y,z));
          if(distance<=0)continue;
          // The body and the current foot support have a small exclusion
          // volume. The vault directly overhead can still be rewritten.
          const away=max(r-1.16,y-pos.y-1.04,pos.y-2.43-y);
          if(away<=0)continue;
          const w=ramp(fraction*1.68)*ramp(distance*.83)*ramp(away/.99)*force;
          if(w<.001)continue;
          if(!written){
            this.recipe.column(x,z,this.sample,this.color,0);
            written=true;
          }
          const index=k+j;
          const old=this.field[index],goal=this.sample[j];
          this.field[index]=old+w*(goal-old);
          this.matter[index]+=w*(this.color[j]-this.matter[index]);
          this.changed++;
        }
        if(written){ax=min(ax,ix);az=min(az,iz);bx=max(bx,ix);bz=max(bz,iz);}
      }
      // The edge owner may be in the next upload range. Rebuild all owners
      // in the same frame, before allowing the renderer to read any of them.
      for(let z=max(0,floor((az-1)/D));z<=min(tiles-1,floor((bz+1)/D));z++)
        for(let x=max(0,floor((ax-1)/D));x<=min(tiles-1,floor((bx+1)/D));x++)
          triangulate(this,this.tiles[z*tiles+x]);
    }
    update(camera,dt){
      const p=camera.position;
      this.stream(p);
      this.previous=this.current;
      this.current=guard(camera);
      this.previous??=this.current;
      this.age+=dt;this.cooldown-=dt;
      if(this.age>this.duration)this.nextRecipe();
      if(this.cooldown>0)return;
      this.cooldown=.048;
      const direction=camera.getWorldDirection(new T.Vector3());
      const angle=Math.atan2(-direction.x,-direction.z);
      const i=this.turn++,phase=i*2.39996323;
      // Frequent strokes in the wake of the gaze, interleaved with a spiral
      // through the rest of the volume. Looking vertically frees the opposite
      // half-space, including the same horizontal coordinates as the camera.
      const near=i%3===0;
      const az=near?angle+sin(phase)*1.14:phase;
      const range=near?3.74:4.8+14.1*this.random();
      const r=near?4.88:4.2+this.random()*2.6;
      const upper=i%4===1;
      const cy=upper?6.37:near?2.36:1.16+this.random()*3.6;
      const cx=p.x+sin(az)*range,cz=p.z+cos(az)*range;
      this.stroke(p,cx,cy,cz,r,upper?5.8:8.25,near?.54:.82);
    }
    // Grounding samples the triangles actually drawn under the capsule.
    // The density interpolation supplies clearance for the rest of the body.
    foot(x,z,level,reach=.28){
      const gx=x/H-this.ox,gz=z/H-this.oz;
      let height=-Infinity;
      for(let tz=floor((gz-.05)/D);tz<=floor((gz+1.05)/D);tz++){
        for(let tx=floor((gx-.05)/D);tx<=floor((gx+1.05)/D);tx++){
          const t=this.tiles[tz*tiles+tx],v=t.points.array,f=t.index.array;
          const end=t.mesh.geometry.drawRange.count;
          for(let j=0;j<end;j+=3){
            const a=f[j]*7,b=f[j+1]*7,c=f[j+2]*7;
            const dx=x-v[a],dz=z-v[a+2];
            if(dx<-.51||dx>.51||dz<-.51||dz>.51)continue;
            const ux=v[b]-v[a],uz=v[b+2]-v[a+2],vx=v[c]-v[a],vz=v[c+2]-v[a+2];
            const det=ux*vz-uz*vx;
            if(det>=-1e-10)continue;
            const s=(dx*vz-dz*vx)/det,t2=(dz*ux-dx*uz)/det;
            if(s<-.00001||t2<-.00001||s+t2>1.00001)continue;
            const y=v[a+1]+s*(v[b+1]-v[a+1])+t2*(v[c+1]-v[a+1]);
            if(y<=level+reach&&y>height)height=y;
          }
        }
      }
      return height;
    }

    density(x,y,z){
      const fx=x/H-this.ox,fz=z/H-this.oz,fy=(y-B)/H;
      const i=floor(fx),j=floor(fy),k=floor(fz),u=fx-i,v=fy-j,w=fz-k;
      const f=this.field,a=offset(i,k)+j;
      const top=(1-u)*(f[a]*(1-v)+f[a+1]*v)+u*(f[a+X]*(1-v)+f[a+X+1]*v);
      const bot=(1-u)*(f[a+Z]*(1-v)+f[a+Z+1]*v)+u*(f[a+Z+X]*(1-v)+f[a+Z+X+1]*v);
      return top+(bot-top)*w;
    }
    tryStep(p,x,z,dist){
      const y=this.foot(x,z,this.ground);
      if(!Number.isFinite(y)||abs(y-this.ground)>.058+dist*.82)return false;
      for(let i=0;i<=6;i++){
        const h=y+.39+.233*i;
        if(this.density(x,h,z)<.207)return false;
        // Blending two fields need not preserve unit gradients. Probe the
        // actual radius as well as the signed value on the centre line.
        for(let j=0;j<8;j++){
          const a=j*Math.PI/4;
          if(this.density(x+.225*sin(a),h,z+.225*cos(a))<.025)return false;
        }
      }
      p.x=x;p.z=z;this.ground=y;return true;
    }
    move(p,dx,dz){
      const length=sqrt(dx*dx+dz*dz);
      if(length<1e-6)return;
      const n=ceil(length/.071);
      dx/=n;dz/=n;
      for(let i=0;i<n;i++){
        if(this.tryStep(p,p.x+dx,p.z+dz,length/n))continue;
        if(abs(dx)>1e-5)this.tryStep(p,p.x+dx,p.z,abs(dx));
        if(abs(dz)>1e-5)this.tryStep(p,p.x,p.z+dz,abs(dz));
      }
    }
  }
  World.metrics={step:H,levels:Y,bottom:B,size:N,stride:W,offset};
  return World;
})();

