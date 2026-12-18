// Painted surfaces. A fixed seed keeps the weave, grain and landscapes still.
const Art = (() => {
  let seed=7331;
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const tau=Math.PI*2;
  let c;
  function paint(w,h,draw,grain=0) {
    const canvas=document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    c=canvas.getContext('2d');
    draw(w,h);
    if(grain) {
      const image=c.getImageData(0,0,w,h), a=image.data;
      for(let i=0;i<a.length;i+=4) {
        const k=(random()-.5)*grain;
        a[i]+=k; a[i+1]+=k; a[i+2]+=k;
      }
      c.putImageData(image,0,0);
    }
    const tex=new THREE.CanvasTexture(canvas);
    tex.anisotropy=8;
    return tex;
  }
  function path(points,color,width=0,close=true) {
    c.beginPath();
    for(const [x,y] of points) c.lineTo(x,y);
    if(close)c.closePath();
    if(width) { c.strokeStyle=color; c.lineWidth=width; c.stroke(); }
    else { c.fillStyle=color; c.fill(); }
  }
  function rect(x,y,w,h,color,l=0) {
    if(l) {c.strokeStyle=color; c.lineWidth=l; c.strokeRect(x,y,w,h);}
    else {c.fillStyle=color; c.fillRect(x,y,w,h);}
  }
  function circle(x,y,r,color,l=0) {
    c.beginPath(); c.arc(x,y,r,0,tau);
    if(l){c.strokeStyle=color; c.lineWidth=l; c.stroke();}
    else {c.fillStyle=color; c.fill();}
  }
  function fade(x,y,r,...stops) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    stops.forEach(([n,v])=>g.addColorStop(n,v));
    return g;
  }
  function star(x,y,n,r,s,color,l=0) {
    path(Array.from({length:n*2},(_,i)=>{
      const a=i*Math.PI/n, b=i%2?s:r;
      return [x+b*Math.sin(a),y+b*Math.cos(a)];
    }),color,l);
  }
  const halo=paint(256,256,()=>{
    rect(0,0,256,256,fade(128,128,128,[0,'#ffffff'],[.09,'#ffffffbe'],[.25,'#ffffff54'],[.55,'#ffffff18'],[1,'#ffffff00']));
  });
  const shadow=paint(128,128,()=>{
    rect(0,0,128,128,fade(64,64,64,[0,'#00000cfa'],[.37,'#000009bc'],[.72,'#00000435'],[1,'#00000300']));
  });
  const stone=paint(768,768,()=>{
    rect(0,0,768,768,'#1c222b');
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      c.save(); c.translate(i*192,j*192);
      const grad=c.createLinearGradient(0,0,130,182);
      grad.addColorStop(0,(i+j)%2?'#435464':'#30414c');
      grad.addColorStop(1,(i+j)%2?'#394754':'#273540');
      rect(1,1,190,190,grad);
      for(let k=0;k<26;k++) {
        let y=random()*310-55;
        const line=[];
        for(let x=0;x<=192;x+=4){
          y+=(random()-.5)*6+1.1;
          if(y>0&&y<192)line.push([x,y]);
        }
        path(line,'#bcd3ce11',random()*1.8+.3,false);
      }
      rect(6,6,180,180,'#88918b52',1.1);
      for(let k=0;k<4;k++){
        path([[0,0],[23,0],[0,23]],'#17242b');
        path([[0,0],[11,0],[0,11]],'#b69760');
        c.translate(192,0); c.rotate(tau/4);
      }
      c.restore();
    }
  },7);
  stone.wrapS=stone.wrapT=THREE.RepeatWrapping;
  stone.repeat.set(3,3);
  function carpet(center) {
    return paint(1024,1024,()=>{
      const gold='#e5ae69', dark='#4b1c2b', light='#f3c885', blue='#27414c';
      rect(0,0,1024,1024,'#972f38');
      for(let i=0;i<=16;i++)for(let j=0;j<=16;j++){
        const x=i*64,y=j*64;
        star(x,y,4,32,15,'#b64c44',1.5);
        star(x,y,8,13,5,'#ce6c4a');
        star(x+32,y+32,4,11,3,'#681d2c');
      }
      for(const [d,w,col] of [[3,6,dark],[10,5,gold],[18,5,dark],[45,48,blue],[71,5,dark],[76,4,light],[84,5,dark],[95,2,gold]]){
        if(center) rect(d,d,1024-2*d,1024-2*d,col,w);
        else for(const x of [d,1024-d])rect(x-w/2,0,w,1024,col);
      }
      for(let k=0;k<(center?4:2);k++){
        for(let i=0;i<16;i++){
          const y=32+i*64;
          star(45,y,4,25,14,gold,2.4);
          star(45,y,8,14,8,i%2?light:'#ca533d');
          circle(45,y+32,4,light);
        }
        c.translate(1024,0);c.rotate(tau/4);
        if(!center){c.translate(1024,0);c.rotate(tau/4);}
      }
      if(center){
        for(let k=0;k<4;k++) {
          path([[100,100],[305,100],[100,305]],dark);
          path([[109,109],[285,109],[109,285]],gold,3);
          star(160,160,8,46,26,gold);
          star(160,160,8,33,12,'#923338');
          c.translate(1024,0);c.rotate(tau/4);
        }
        for(const [r,s,col] of [[403,282,gold],[393,277,dark],[363,263,light],[350,254,blue],[305,236,gold],[296,230,'#681d2c']])star(512,512,12,r,s,col);
        for(let i=0;i<24;i++){
          const a=i*tau/24;
          star(512+Math.cos(a)*238,512+Math.sin(a)*238,4,18,6,gold);
        }
        for(const r of [206,194,154,144])circle(512,512,r,gold,4);
        star(512,512,16,187,105,light);
      }
      for(let y=0;y<1024;y+=3)rect(0,y,1024,1,'#31152730');
    },22);
  }

  // Layered gouache mountain ranges. The lower half catches a broken reflection.
  function vista(kind) {
    const [zenith,horizon,water,far,near,sun]=[
      ['#0c1842','#7edce4','#133354','#5689ae','#102c49','#fff7d8'],
      ['#352143','#ffab68','#622741','#b45350','#491d38','#fff4b3'],
      ['#082437','#91f0cf','#10565b','#39818a','#092e3c','#d6fff4'],
      ['#311e54','#ff9ba7','#512c65','#906598','#2d1e48','#ffe4d0']
    ][kind];
    return paint(1024,1024,(w,h)=>{
      const grad=c.createLinearGradient(0,0,0,h);
      grad.addColorStop(0,zenith); grad.addColorStop(.62,horizon); grad.addColorStop(1,water);
      rect(0,0,w,h,grad);
      for(let i=0;i<1200;i++){
        const x=random()*w,y=random()*568;
        circle(x,y,random()*1.6+.35,'#ffecccaa');
        if(i%37===0)star(x,y,4,random()*7+3,1.4,'#fff7df');
      }
      const x0=[512,355,672,488][kind], y0=kind?371:336, r=kind?127:134;
      circle(x0,y0,340,fade(x0,y0,340,[0,sun+'ef'],[.42,sun+'5a'],[1,sun+'00']));
      for(const d of [13,20,59,145])circle(x0,y0,r+d,'#fff0af88',1.7);
      for(let i=0;i<60;i++){
        const a=i*tau/60,dx=Math.sin(a),dy=Math.cos(a),l=r+(i%5?64:88);
        path([[x0+dx*(r+48),y0+dy*(r+48)],[x0+dx*l,y0+dy*l]],'#fff7cbaa',2,false);
      }
      circle(x0,y0,r,sun);
      if(kind===3)circle(x0+36,y0-36,r*.95,'#8a5174');
      for(let i=0;i<65;i++){
        const x=random()*1200-180,y=335+random()*268;
        rect(x,y,random()*210,random()*4+1,'#ffefc940');
      }
      for(let i=0;i<8;i++){
        const x=(kind===2?165:666)+i*20, y=345+Math.sin(i*.85)*23-i*6;
        path([[x-10,y-3],[x-3,y-2],[x,y+1],[x+5,y-6],[x+12,y-8],[x,y+5]],near);
      }
      for(let j=0;j<5;j++){
        const points=[];
        let v=0;
        for(let x=0;x<=1024;x+=2){
          v=v*.93+random()*9-4.5;
          const y=487+j*38+Math.sin(x*.017+j*2.2)*30+Math.sin(x*.043+j)*10+v+95*Math.cos((x-x0)*.007);
          points.push([x,Math.min(y,701)]);
        }
        path([...points,[1024,710],[0,710]],j<3?far:near);
        if(j<4)rect(0,0,w,710,fade(x0,675,370,[0,horizon+'94'],[1,horizon+'00']));
      }
      const lake=c.createLinearGradient(0,700,0,h);
      lake.addColorStop(0,horizon); lake.addColorStop(1,water);
      rect(0,700,w,324,lake);
      for(let i=0;i<2750;i++){
        const x=random()*w,y=random()*317+701;
        rect(x,y,random()*65,random()*3,Math.abs(x-x0+18)<random()*116?sun+'b0':near+'55');
      }
      for(let k=0;k<2;k++){
        path([[0,728],[450,937],[536,1024],[0,1024]],near);
        for(let i=0;i<95;i++){
          const x=random()*413,y=725+x*.55,h=(.35+random())*(320-x*.6);
          rect(x-2,y-h,4,h,near);
          for(let l=0;l<26;l++){
            const b=l/26, t=h*(.1+b*.9), a=(.3+random())*t*.22;
            path([[x,y-h+t*.67],[x+a,y-h+t],[x,y-h+t*.9],[x-a*.8,y-h+t*.97]],near);
          }
        }
        c.translate(1024,0); c.scale(-1,1);
      }
    },9);
  }
  return { random,halo,shadow,stone,rug:carpet(true),runner:carpet(false),views:[0,1,2,3].map(vista) };
})();
