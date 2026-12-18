// Rebuild the offline comparison plates with the game's own WebGL renderer.
// Run node tools/capture-report.mjs and open the printed loopback address.
import { createServer } from "node:http";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

const library = process.argv[2]==="bindery";
const rooms = process.argv[2]==="rooms";
const assets = new URL(rooms?"../lab/rooms/":library?"../lab/bindery/":"../lab/fold/", import.meta.url);
const sources = ["vendor/three.r170.min.js", "field.js", ...(rooms?
  ["stone.js","rooms/plan.js","rooms/light.js","rooms/build.js","rooms/map.js","rooms/game.js"]:library?
  ["bindery/plan.js","stone.js","bindery/paper.js","bindery/cut.js"]:["surface.js", "stone.js"])];
const token = randomUUID();
const seed = rooms ? 389 : library ? 0xdec0 : 0x2dc5af;
const frames = new Set(["back", "front"].flatMap(view =>
  [0,44].flatMap(step => ["","-wire"].map(wire => view+"-"+step+wire+".webp"))));

const page = `<!DOCTYPE html><meta charset="utf-8"><title>实验图版</title>
<style>body{background:#14232c;color:white;font:16px system-ui}img{width:100%}figure{margin:10px;max-width:46%;display:inline-block}</style>
<p>正在渲染实验图版…</p>
${sources.map(s=>'<script src="/'+s+'"></script>').join("")}
<script>
async function capture() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(1440,810);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(66,16/9,.04,${rooms?48:26});
  camera.rotation.order = "YXZ";
  const world = new Manifold(scene,${seed});
  camera.position.set(world.start?.x??0,world.ground+1.62,world.start?.z??0);
  const show = Stone.display(renderer,scene,camera);
  for (const step of [0,44]) {
    camera.rotation.set(.064,0,0);
    if (world.start) {
      for(let i=0;i<step*2;i++) world.update(camera,.0435);
    } else for(let i=0;i<step;i++) world.update(camera,.051,Infinity);
    for(const view of ["back","front"]){
      camera.rotation.y = view==="back"?Math.PI:0;
      camera.updateMatrixWorld();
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
  document.querySelector("p").textContent="完成";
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
  if(!frames.size)server.close();
});
server.listen(0,"127.0.0.1",()=>console.log("http://127.0.0.1:"+server.address().port+"/"));
