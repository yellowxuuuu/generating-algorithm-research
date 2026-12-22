(()=>{
  const T=THREE, canvas=document.querySelector('canvas'),stick=document.querySelector('#stick');
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(66,1,.04,26);

  camera.rotation.order='YXZ';
  camera.position.set(0,1.62,0);
  let yaw=0,pitch=.064,wire=false;
  function resize() {
    camera.aspect=innerWidth/innerHeight;
    camera.fov=camera.aspect<1?78:66;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(2600000/(innerWidth*innerHeight))));
    renderer.setSize(innerWidth,innerHeight,false);
  }
  resize();
  addEventListener('resize',resize);
  const world=new Manifold(scene);
  if(world.start){
    camera.position.set(world.start.x,world.ground+1.62,world.start.z);
    camera.far=world.far||48;
    pitch=world.pitch??pitch;
    yaw=world.yaw??yaw;
    camera.updateProjectionMatrix();
    if(world.extension?.split){
      world.extension.frameShelf(camera,false);
      pitch=camera.rotation.x;yaw=camera.rotation.y;
    }
    if(world.fly){
      camera.rotation.set(pitch,yaw,0);world.observe(camera);pitch=camera.rotation.x;yaw=camera.rotation.y;
    }
  }
  const keys=new Set(),moveStick=new T.Vector2();
  let walking=null,looking=null,fromX,fromY,lastX,lastY,freeLook=false,edgeTurn=0;
  function activateMouse(){
    freeLook=true;edgeTurn=0;
    canvas.focus({preventScroll:true});
    canvas.style.cursor='none';
    // Embedded browsers may refuse pointer lock. Keep tracking the cursor
    // over the canvas in that case, without needing a held mouse button.
    try {canvas.requestPointerLock?.()?.catch(()=>{});} catch {}
  }
  document.addEventListener('pointerlockchange',()=>{
    freeLook=document.pointerLockElement===canvas;edgeTurn=0;
    canvas.style.cursor=freeLook?'none':'grab';
    keys.clear();
  });
  const controls=['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyR','KeyF','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  if(world.observe)controls.push('Space');
  function switchView(){
    camera.rotation.set(pitch,yaw,0);
    world.observe(camera);
    yaw=camera.rotation.y;pitch=camera.rotation.x;
    velocity.set(0,0);keys.clear();edgeTurn=0;
  }
  if(world.observe)world.switchView=switchView;
  addEventListener('keydown',e=>{
    if(e.code==='Escape'){freeLook=false;edgeTurn=0;canvas.style.cursor='grab';}
    if(world.observe&&e.code==='KeyC'&&!e.repeat&&!e.ctrlKey&&!e.metaKey){
      switchView();return;
    }
    if(world.act&&!world.observer&&(e.code==='Space'||e.code==='KeyE')&&!e.ctrlKey&&!e.metaKey){
      e.preventDefault();if(!e.repeat)world.act(camera);return;
    }
    if(e.code==='KeyV'&&!e.repeat)wire=!wire;
    if(!controls.includes(e.code))return;
    e.preventDefault(); keys.add(e.code);
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  function look(dx,dy,speed) {
    yaw-=dx*speed;
    pitch=T.MathUtils.clamp(pitch-dy*speed,-1.42,1.49);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(world.act&&e.pointerType==='mouse'&&e.button===0&&freeLook){
      world.act(camera);return;
    }
    if(document.pointerLockElement===canvas)return;
    if(e.pointerType==='mouse'){
      if(e.button===0)activateMouse();
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    if(e.pointerType==='touch'&&e.clientX<innerWidth*.42&&walking===null){
      walking=e.pointerId;
      fromX=e.clientX;fromY=e.clientY;
      stick.style.left=fromX+'px'; stick.style.top=fromY+'px'; stick.hidden=false;
    }else if(looking===null){
      looking=e.pointerId;
      lastX=e.clientX; lastY=e.clientY;
    }
  });
  canvas.addEventListener('pointermove',e=>{
    if(walking===e.pointerId){
      moveStick.set(e.clientX-fromX,e.clientY-fromY).multiplyScalar(1/46).clampLength(0,1);
      stick.firstElementChild.style.transform='translate('+moveStick.x*38+'px,'+moveStick.y*38+'px)';
    }else if(looking===e.pointerId){
      look(e.clientX-lastX,e.clientY-lastY,3.8/Math.min(innerWidth,innerHeight));
      lastX=e.clientX;lastY=e.clientY;
    }
  });
  function release(e){
    if(e.pointerId===walking){
      walking=null;moveStick.set(0,0);stick.hidden=true;
      stick.firstElementChild.style.transform='';
    }
    if(e.pointerId===looking)looking=null;
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,release);
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===canvas)look(e.movementX,e.movementY,.0024);
    else if(freeLook&&e.target===canvas){
      look(e.movementX,e.movementY,3.5/Math.min(innerWidth,innerHeight));
      const x=e.clientX/innerWidth*2-1;
      edgeTurn=-Math.sign(x)*Math.max(0,Math.abs(x)-.91)/.09;
    }
  });
  canvas.addEventListener('mouseleave',()=>{edgeTurn=0;});
  function releaseLook(){
    freeLook=false;edgeTurn=0;canvas.style.cursor='grab';
    keys.clear();release({pointerId:walking});release({pointerId:looking});
  }
  addEventListener('blur',releaseLook);
  if(world.observe)world.releaseLook=releaseLook;

  const velocity=new T.Vector2();
  let stride=0;
  function walk(dt) {
    const held=(...items)=>Number(items.some(k=>keys.has(k)));
    const turn=world.observe?0:held('KeyQ')-held('KeyE');
    yaw+=(held('ArrowLeft')-held('ArrowRight')+turn+edgeTurn)*dt*2.22;
    pitch=T.MathUtils.clamp(pitch+(held('KeyR')-held('KeyF'))*dt*1.86,-1.42,1.49);
    const side=held('KeyD')-held('KeyA')+moveStick.x;
    const front=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')-moveStick.y;
    const speed=held('ShiftLeft','ShiftRight')?4.75:2.85;
    const k=speed/Math.max(1,Math.hypot(side,front));
    const c=Math.cos(yaw),s=Math.sin(yaw),lerp=1-Math.exp(-dt*16);
    velocity.x+=((side*c-front*s)*k-velocity.x)*lerp;
    velocity.y+=((-side*s-front*c)*k-velocity.y)*lerp;
    const p=camera.position,x=p.x,z=p.z;
    if(world.observer){
      p.x+=velocity.x*dt;p.z+=velocity.y*dt;
      p.y=T.MathUtils.clamp(p.y+(held('Space','KeyE')-held('KeyQ'))*dt*4,.17,13);
      world.limitFlight(p);
      camera.rotation.set(pitch,yaw,0);
      return;
    }
    world.move(p,velocity.x*dt,velocity.y*dt);
    const dist=Math.hypot(p.x-x,p.z-z);
    stride+=dist*4.8;
    const ground=world.cameraGround?world.cameraGround(dt):world.ground;
    p.y=ground+1.62+.019*Math.sin(stride)*Math.min(1,velocity.length()/2);
    camera.rotation.set(pitch,yaw,0);
  }

  const display=Stone.display(renderer,scene,camera);
  let last=performance.now();
  function draw(now){
    const dt=Math.max(0,Math.min(.055,(now-last)/1000));
    last=now;
    walk(dt);
    world.update(camera,dt);
    if(world.draw)world.draw(display,camera,wire,renderer);
    else display(wire);
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
