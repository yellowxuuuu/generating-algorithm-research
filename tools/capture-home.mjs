// Rebuild the offline comparison plates with the game's own WebGL renderer.
// Run node tools/capture-home.mjs and open the printed loopback address.
import { createServer } from "node:http";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

const wing=process.argv[2]==="wing";
const assets = new URL(wing?"../lab/wing/":"../lab/home/",import.meta.url);
const sources=["vendor/three.r170.min.js","stone.js","rooms/plan.js","rooms/build.js",
  ...["life","space","veil","run","light","build","view","game"].map(s=>"home/"+s+".js")];
if(wing)sources.push(...["craft","glaze","sight","route","flight","play"].map(s=>"wing/"+s+".js"));
const token=randomUUID();
const frames=new Set(["front","back"].flatMap(name=>[0,44].flatMap(i=>
  ["","-wire"].map(style=>name+"-"+i+style+".webp"))));
const page = `<!DOCTYPE html><meta charset="utf-8"><title>实验图版</title>
<style>body{background:#14232c;color:white;font:16px system-ui}img{width:100%}figure{margin:10px;max-width:46%;display:inline-block}</style>
<p>正在渲染实验图版…</p>
${sources.map(s=>'<script src="/'+s+'"></script>').join("")}
<script>
async function capture() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(1440,810);
  const scene = new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(66,16/9,.04,Home.FAR);
  camera.rotation.order="YXZ";
  const world=new Manifold(scene,12),{x,z}=world.start;
  const story=world.extension?.story,shelf=story?.sites[1];
  let closeUp=!!story;
  const player=()=>{
    camera.position.set(x,1.62,z);camera.rotation.set(world.pitch,world.yaw||0,0);
    if(closeUp)world.extension.frameShelf(camera,false);
    camera.far=Home.FAR;camera.updateProjectionMatrix();camera.updateMatrixWorld();
    camera.userData.clipRadius=Home.FAR;camera.userData.cut=0;
    world.mat.uniforms.cut.value=0;world.mat.uniforms.radius.value=Home.FAR;
  };
  player();
  if(story){
    // Hold animated guidance constant. Both cameras sample the exact
    // same scene. Only the player's view is given to the generator.
    world.update(camera,0);story.update=()=>{};
    Object.assign(world.run.settings,{tries:0,details:6});
  }
  const revision=()=>world.run.edits+(world.extension?.tallies.edits||0);
  let shelfEdits=0;
  const show=Stone.display(renderer,scene,camera),gl=renderer.getContext();
  const pixel=()=>{
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,out=new Uint8Array(4*w*h);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,out);
    return out;
  };
  let comparisons=0,hidden=0,diffs=0,edits=0,edge=0;
  // On a continuous walk the old cache must already cover the new
  // view, even at the maximum travel distance in a rendered frame.
  let reloads=0,cacheDiffs=0;
  function walk(){
    player();renderer.setSize(480,270);
    for(const dir of [-1,1]){
      for(let i=0;i<19;i++){
        const p=camera.position;
        world.move(p,0,dir*.26);
        if(Math.hypot(p.x-world.cache[0],p.z-world.cache[1])<=.76)continue;
        camera.updateMatrixWorld();show(false);
        const old=pixel();
        world.update(camera,0);
        show(false);
        const fresh=pixel();
        for(let k=0;k<old.length;k+=4)if(old[k]!==fresh[k]||old[k+1]!==fresh[k+1]||old[k+2]!==fresh[k+2])cacheDiffs++;
        reloads++;
      }
    }
  }
  function check(wire){
    camera.updateMatrixWorld();
    show(wire);
    const old=pixel(),n=revision();
    world.update(camera,.43001);
    if(revision()===n)return;
    if(closeUp)shelfEdits+=world.history.filter(e=>e.alpha===1&&e.change.gone[0].owner===shelf).length;
    show(wire);
    const fresh=pixel();
    if(!old.some((v,i)=>i%4===0&&v!==old[0]))throw Error("Empty framebuffer");
    let d=0;
    for(let i=0;i<old.length;i+=4)if(old[i]!==fresh[i]||old[i+1]!==fresh[i+1]||old[i+2]!==fresh[i+2])d++;
    if(d)console.warn("changed",edits,d,wire,JSON.stringify(camera.position),JSON.stringify(world.history.at(-1)));
    diffs+=d;comparisons+=old.length/4;edits++;
    if(world.history.at(-1).verdict==="occluded")hidden++;
  }
  for (const step of [0,44]) {
    player();
    if(step)for(let i=0;i<(story?8:4);i++)check(false);
    for(const view of ["back","front"]){
      player();
      if(view==="back"&&story){
        world.extension.frameShelf(camera,true);
      }else if(view==="back"){
        camera.position.set(x-8.04,5.24,z-7.13);camera.rotation.set(-1.15,-Math.PI/2,0);
        camera.far=33;camera.updateProjectionMatrix();camera.updateMatrixWorld();
        camera.userData.clipRadius=34;camera.userData.cut=3.015;
        world.mat.uniforms.cut.value=3.015;world.mat.uniforms.radius.value=34;
      }
      for(const wire of [false,true]){
        const name = view+"-"+step+(wire?"-wire":"")+".webp";
        show(wire);
        const blob = await new Promise(done=>renderer.domElement.toBlob(done,"image/webp",.94));
        const response = await fetch("/${token}/"+name,{method:"POST",body:blob});
        if(!response.ok)throw Error(name);
        const item = document.createElement("figure");
        item.innerHTML = '<img src="'+URL.createObjectURL(blob)+'"><figcaption>'+name+'</figcaption>';
        if(!wire)document.body.append(item);
      }
    }
  }
  closeUp=false;
  if(story)Object.assign(world.run.settings,{tries:13,details:3});
  player();
  // Render before and after each accepted edit from precisely the same
  // pose. Include narrow fields, wireframes and small offsets at jambs.
  for(let i=0;i<64;i++){
    const portrait=i%4===3;
    renderer.setSize(portrait?270:480,portrait?480:270);
    camera.aspect=portrait?9/16:16/9;camera.fov=portrait?78:66;
    camera.updateProjectionMatrix();
    camera.rotation.set(.89*Math.sin(i*.33),.34*i,0);
    const doors=world.run.s.walls.filter(e=>e.door&&Life.gap(x,z,Veil.box(e))<6.4);
    const door=doors[i%doors.length];
    if(door&&i%4<3){
      const t=door.door[i%2?"lo":"hi"]+.01*Math.sin(i);
      const [u,v]=Rooms.point(door.a,door.p+(i%3?.66:-.66),t);
      if(!world.run.blocked(u,v)){
        camera.position.set(u,1.62,v);edge++;
        camera.rotation.set(.31*Math.sin(i),Math.atan2(u-x,v-z)+Math.sin(i)*.53,0);
      }
    }else camera.position.set(x,1.62,z);
    // Each door is a teleport. Bring the local cache to the test pose
    // before saving its reference frame, as a normal walk does each frame.
    const p=camera.position;
    world.run.stream(p.x,p.z);world.sync(p.x,p.z);
    check(i%5===0);
  }
  player();camera.aspect=16/9;camera.fov=66;
  world.sync(x,z);
  walk();
  const data={edits,hidden,edge,comparisons,diffs,reloads,cacheDiffs};
  if(story)Object.assign(data,{shelfEdits,parts:world.extension.tallies});
  document.querySelector("p").textContent=JSON.stringify(data);
  await fetch("/${token}/result",{method:"POST",body:JSON.stringify(data)});
  renderer.dispose();
}
capture().catch(e=>document.querySelector("p").textContent=String(e));
</script>`;
mkdirSync(assets,{recursive:true});
const server=createServer(async (req,res)=>{
  const file = req.url.slice(1);
  const fail = ()=>{res.writeHead(400);res.end();};
  if(req.headers.host!==server.address().address+":"+server.address().port)return fail();
  if(req.method==="GET" && !file){
    res.writeHead(200,{"content-type":"text/html; charset=utf-8","cache-control":"no-store"});
    return res.end(page);
  }
  if(req.method==="GET" && sources.includes(file)){
    res.writeHead(200,{"content-type":"application/javascript"});
    return res.end(readFileSync(new URL("../afterglance/"+file,import.meta.url)));
  }
  const [key,name]=file.split("/");
  if(req.method==="POST"&&key===token&&name==="result"&&!frames.size){
    let data="";for await(const part of req)data+=part;
    const stats=JSON.parse(data);console.log(stats);
    if(stats.diffs!==0||!(stats.parts?.covered||stats.hidden)||!stats.edge||!stats.reloads||stats.cacheDiffs!==0||
       wing&&!stats.shelfEdits)process.exitCode=1;
    res.end("ok");server.close();return;
  }
  if(req.method!=="POST" || key!==token || !frames.has(name) || req.headers["content-type"]!=="image/webp")return fail();
  const bytes=Number(req.headers["content-length"]);
  if(!(bytes>1000 && bytes<5e6))return fail();
  const chunks=[];
  for await(const chunk of req)chunks.push(chunk);
  const image=Buffer.concat(chunks);
  if(image.toString("ascii",8,12)!=="WEBP")return fail();
  writeFileSync(new URL(name,assets),image);
  console.log(name,image.length);
  frames.delete(name);
  res.end("ok");

});
server.listen(0,"127.0.0.1",()=>console.log("http://127.0.0.1:"+server.address().port+"/"));
