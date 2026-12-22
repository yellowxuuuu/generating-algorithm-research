// Dependency-free checks for the model, its drawing commands, and offline entry points.
import {readFileSync, existsSync} from "node:fs";
import {runInNewContext} from "node:vm";
import assert from "node:assert/strict";
const path=file=>new URL("../"+file,import.meta.url);
const read=file=>readFileSync(path(file),"utf8");
const deps=Array.from(read("index.html").matchAll(/(?:src|href)="((?:lab\/)[^"]+)"/g),m=>m[1]);
for(const file of deps)assert.ok(existsSync(path(file)),file);
const scripts=Array.from(read("index.html").matchAll(/<script src="([^"]+)"/g),m=>m[1])
  .filter(f=>f!=="lab/app.js").map(read);
const api=runInNewContext(scripts.join("\n")+`
  ;({experiments,chapters,notes,terms,neighbors:gridNeighbors,atlas,boards,guide,
     initialGuide,guideStep,guideAction,guideControls,noteGroups,cardPicture,captions,theoryCards,comparisonQuestions,essay,essayBlocks,essayFigures,foldReport,foldFigures,Strata,binderyReport,roomsReport,RoomMap})`);
const {experiments,chapters,notes,terms,neighbors}=api;
const byId=new Map(experiments.map(e=>[e.id,e]));
assert.equal(byId.size,experiments.length);
assert.equal(chapters.length,notes.length);
for(const [i,note] of notes.entries()){
  assert.ok(experiments.some(e=>e.chapter===i+1));
  assert.equal(read("research/"+note.file).replace(/\r\n/g,"\n").trim(),note.text);
}
for(const [,,,id] of terms)assert.ok(byId.has(id),id);
function params(spec) {return Object.fromEntries(spec.fields.map(f=>[f.key,f.value]));}
function simulate(id,replace={}) {
  const spec=byId.get(id);
  return spec.build({...params(spec),...replace});
}
const checkNumbers=(...args)=>{
  for(const x of args)if(typeof x==="number"&&!Number.isFinite(x))throw Error("Non-finite drawing coordinate");
};
const ctx={createLinearGradient:()=>({addColorStop(){}})};
for(const name of "save restore translate scale beginPath closePath arc moveTo lineTo ellipse clip fill stroke setLineDash fillRect strokeRect roundRect fillText".split(" "))ctx[name]=checkNumbers;
let frames=0,cases=0;
for(const e of experiments){
  assert.ok(e.quiz[1][e.quiz[2]]&&e.code.length&&e.theory.length&&e.hint,e.id);
  assert.equal(new Set(e.fields.map(f=>f.key)).size,e.fields.length);
  const def=params(e),scenarios=[def];
  for(const f of e.fields){
    const vals=f.options?f.options.map((_,i)=>i):[f.min??0,f.max??999999];
    for(const value of vals)scenarios.push({...def,[f.key]:value});
  }
  for(const opts of scenarios) {
    const m=e.build(opts);cases++;
    assert.ok(Number.isInteger(m.count)&&m.count>=2,e.id);
    assert.ok((m.preview??0)<m.count);
    for(let i=0;i<m.count;i++){
      const text=m.explain(i);
      assert.ok(text.length===2&&text.every(Boolean)&&!/NaN|undefined/.test(text.join("")),e.id);
      const view={w:620,h:410,angle:.68,tilt:.46,zoom:1,mode:0};
      m.draw(ctx,i,0,view);frames++;
      if(m.interpolate&&i<m.count-1)m.draw(ctx,i,.4,view);
      if(m.probe){
        if(e.id==="noise")m.draw(ctx,i,0,{...view,mode:1});
        const probe=m.probe,k=Math.floor(probe.h/2)*probe.w+Math.floor(probe.w/2);
        assert.equal(probe.pick(...probe.pos(k)),k);
        assert.ok(probe.describe(k,i).every(Boolean));
      }
    }
  }
}
for(let seed=0;seed<40;seed++){
  const {points}=simulate("poisson",{seed,dist:46,tries:10});
  for(let j=0;j<points.length;j++)for(let i=0;i<j;i++)assert.ok(Math.hypot(points[i][0]-points[j][0],points[i][1]-points[j][1])>=46-1e-9);
  const w=6+seed%7,tiles=simulate("wfc",{seed,width:w,edge:seed%3}).frames.at(-1).cells;
  tiles.forEach((a,i)=>{
    assert.equal(a.length,1);
    for(const k of neighbors(i,w,tiles.length/w))assert.ok(Math.abs(a[0]-tiles[k][0])<=1);
  });
  const maze=simulate("maze",{seed,bias:seed%3}),seen=new Set([0]);
  for(const [a,b] of maze.edges) {
    assert.ok(seen.has(a)&&!seen.has(b)&&neighbors(a,10,6).includes(b));seen.add(b);
  }
  assert.equal(seen.size,60);
  const bags=simulate("bag",{seed}).b,cool=simulate("bag",{seed,mode:1}).b;
  for(let i=0;i<12;i+=3)assert.equal(new Set(bags.slice(i,i+3)).size,3);
  assert.ok(cool.every((v,i)=>v!==cool[i-1]));
  const split=simulate("streams",{seed,split:1});
  assert.deepEqual(split.rooms,split.reference);
  assert.equal(simulate("evaluate",{seed}).bins.reduce((x,y)=>x+y),100);
}
for(let rule=0;rule<3;rule++){
  const layout=simulate("furniture",{rule}).frames.at(-1).best;
  assert.equal(!!layout.path.length,rule>=1);assert.equal(layout.clear,rule===2);
}
const single=simulate("poisson",{seed:7,tries:2,dist:80});
assert.equal(single.points.length,1);
for(let i=0;i<single.count;i++)single.draw(ctx,i,0,{});
const land=simulate("noise"),flood=simulate("noise",{sea:13});
assert.ok(land.land>flood.land);
assert.deepEqual(land.field,flood.field);
assert.equal(simulate("lock",{key:1}).reachable,false);
assert.equal(simulate("lock",{key:1,shortcut:1}).reachable,true);
assert.equal(simulate("lock",{must:1}).reachable,false);
assert.equal(simulate("turn",{mirror:1}).frames.at(-1).changed,false);
assert.equal(simulate("turn",{save:1}).frames.at(-1).lost,true);
assert.equal(simulate("memory",{type:1}).frames.at(-1).shown,120);
assert.equal(simulate("lsystem").frames.at(-1).tips.length,3**5);
for(const x of [30,200,385])for(const y of [-125,0,125]){
  for(const {end,elbow} of simulate("ik",{x,y}).frames){
    assert.ok(Math.abs(Math.hypot(...elbow)-144)<1e-7);
    assert.ok(Math.abs(Math.hypot(end[0]-elbow[0],end[1]-elbow[1])-144)<1e-7);
  }
}
console.log("Passed: "+experiments.length+" experiments, "+cases+" parameter sets, "+frames+" frame checks, "+terms.length+" terms, "+notes.length+" offline notes.");

const {atlas,boards,guide,initialGuide,guideStep,guideAction,guideControls,noteGroups,cardPicture,captions,theoryCards}=api;
const validSVG=(markup,label)=>{
  assert.ok(markup.length>80&&!/NaN|undefined|Infinity/.test(markup),label);
  assert.equal((markup.match(/<g\b/g)||[]).length,(markup.match(/<\/g>/g)||[]).length,label);
};
assert.equal(guide.length,notes.length);
for(const [k,g] of guide.entries()){
  const n=k+1,s=initialGuide(n);
  assert.equal(g.steps.length,3);
  assert.ok(g.quiz[1][g.quiz[2]]);
  const groups=noteGroups(n);
  assert.equal(groups.map((p,j)=>(j?"## ":"# ")+p.name+"\n"+p.lines.join("\n")).join("\n")===notes[k].text,true,notes[k].file);
  for(let step=0;step<3;step++){
    guideStep(n,s,step);
    validSVG(g.draw(s),g.concept);
    const [caption,controls]=guideControls(n,s);
    assert.ok(caption&&controls.includes("data-op="));
    for(const [,action,v] of controls.matchAll(/data-op="(\w+)" data-v="(-?\d+)"/g)){
      if(action==="auto")continue;
      const sample={...s};
      guideAction(n,sample,action,+v);
      validSVG(g.draw(sample),action);
    }
  }
}
let panels=0,rows=0;
for(const [k,note] of notes.entries()){
  const tables=note.text.match(/(?:^\|.*(?:\n|$))+/gm)||[];
  assert.equal(tables.length,api.comparisonQuestions[k].length,note.file);
  for(const table of tables){
    const [head,rule,...data]=table.trim().split("\n");
    assert.ok(rule&&data.length);
    const count=head.split("|").length;
    assert.ok(data.every(row=>row.split("|").length===count),note.file);
    panels++;rows+=data.length;
  }
}
console.log("Passed: "+panels+" comparison tables with "+rows+" cases.");
const sources=atlas.cells.filter(c=>!c.sea);
for(const tile of sources){
  assert.ok(!/(?:^|[L ])(?:0|600|380)\.00(?:[ LZ]|$)/.test(tile.path),"Land at viewport edge");
  const p=atlas.river(tile.id);
  assert.ok(p.at(-1).sea);assert.equal(p.length,tile.d+1);
  for(let j=1;j<p.length;j++){
    assert.ok(p[j-1].near.includes(p[j])&&p[j].near.includes(p[j-1]));
    assert.equal(p[j-1].d-p[j].d,1);
  }
}
const room=initialGuide(4);
guideAction(4,room,"flip");
guideAction(4,room,"object",room.target);
assert.ok(room.found&&room.flipped);
guideStep(4,room,2);
let view=guide[3].draw(room);
guideAction(4,room,"flip");
assert.ok(guide[3].draw(room)!==view);
const adjacent=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])===1;
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
for(let j=5;j>0;j--){
  const [box,p]=boards.positions[j],[dest,q]=boards.positions[j-1];
  for(const [x,y] of [box,p,dest,q])assert.ok(!boards.blocked.includes(y*7+x)&&x>=0&&x<7&&y>=0&&y<6);
  assert.ok(adjacent(p,q)&&!same(dest,q));
  if(same(box,q))assert.ok(same(dest,[2*q[0]-p[0],2*q[1]-p[1]]));
  else assert.ok(same(box,dest));
}
assert.equal(boards.score({step:0,hole:3}).score,0);
for(let hole=0;hole<7;hole++){
  assert.equal(boards.score({step:1,hole}).score,10);
  assert.equal(boards.score({step:2,hole}).score,20+2*Math.abs(hole-3));
}
for(const m of boards.archive){
  assert.equal(m.path.length-1,m.bucket%2?10:8);
  assert.equal(m.points,m.coins.length);
  assert.equal(m.water.length>0,m.bucket>=2);
}
for(const limit of [4,8,12]){
  const winners=boards.best(limit);
  for(const m of boards.archive.slice(0,limit))assert.ok(winners[m.bucket].points>=m.points);
}
assert.equal(captions.length,terms.length);
for(const [i,[term]] of terms.entries()){
  const a=cardPicture(i),b=cardPicture(i,true);
  validSVG(a,term);validSVG(b,term);
  assert.ok(a.replace(/aria-label="[^"]*"/,"")!==b.replace(/aria-label="[^"]*"/,""),term);
}
for(const e of experiments)assert.ok(theoryCards(e).includes("data-flip-card"),e.id);
console.log("Passed: "+guide.length*3+" guide steps, "+sources.length+" rivers, all inverse pushes, 7 door positions, 12 archive maps, "+terms.length*2+" card states.");

const {essay,essayBlocks,essayFigures}=api;
assert.equal(essay.length,9);
const article=essay.map(s=>s.body).join("\n"),routes=[...article.matchAll(/\]\((#[^)]+)\)/g)].map(m=>m[1]);
for(const dest of routes){
  const [type,name,sub,part]=dest.slice(1).split("/");
  if(type==="lab")assert.ok(byId.has(name),dest);
  else if(type==="report")assert.ok(!name||api.foldReport.series.some(s=>s.items.some(([id])=>id===name)),dest);
  else {
    assert.equal(type,"notes");
    assert.ok(notes[+name-1],dest);
    if(sub)assert.ok(sub==="read"&&noteGroups(+name)[+part],dest);
  }
}
for(const e of experiments)assert.ok(routes.includes("#lab/"+e.id),e.id);
for(let n=1;n<=9;n++)assert.ok(routes.some(r=>r.split("/")[1]===String(n)),"Chapter "+n);
const figureKeys=essayBlocks.flat().filter(b=>b.startsWith("@")).map(b=>b.slice(1));
assert.equal(figureKeys.length,Object.keys(essayFigures.figures).length);
for(const k of figureKeys){
  const markup=essayFigures.markup(k);
  assert.ok(markup.includes("figcaption")&&!/undefined|NaN|Infinity|<details/.test(markup),k);
}
const {findPath,finishTiles,compare,gapResult}=essayFigures;
assert.match(gapResult(30),/还差 10/);
assert.match(gapResult(60),/站不下/);
assert.match(gapResult(90),/足够站人/);
for(const key of [1,2])for(const door of [false,true])for(const take of [false,true]){
  const path=findPath(key,door,take);
  assert.equal(path.length,door?2:key===1&&take?4:0);
  if(!door&&path.length)assert.equal(path[2],"取钥匙");
}
assert.equal(finishTiles(0).remaining.join(),"1");
assert.equal(finishTiles(1).remaining.join(),"2");
assert.equal(finishTiles(-1).remaining.length,0);
for(const need of [60,90,110])for(const mirror of [true,false])for(const prefer of ["near","light"]){
  const {winner,options}=compare({need,mirror,prefer});
  const valid=options.filter(p=>p.space>=need&&(!mirror||p.name!=="南窗下"));
  assert.equal(!!winner,valid.length>0);
  if(winner)assert.ok(valid.includes(winner)&&valid.every(p=>prefer==="near"?p.steps>=winner.steps:p.light<=winner.light));
}
console.log("Passed: "+essay.length+" essay sections, "+routes.length+" internal links, "+figureKeys.length+" in-text figures, all route and table-placement scenarios.");

// Compare the illustrations with the game, including the full 3-D frustum
// guard and a real mesh rebuild. Rendering the article itself needs no WebGL.
const {foldFigures:fig,foldReport:report,Strata}=api;
const body=report.markup();
for(const [id] of report.items)assert.ok(body.includes('id="fold-'+id+'"'));
for(const [,file] of body.matchAll(/href="(afterglance\/[^"]+)"/g))assert.ok(existsSync(path(file)),file);
assert.doesNotMatch(body,/undefined|NaN|Infinity/);
for(const {folder} of report.series)for(const view of ["front","back"])for(const style of ["","-wire"]){
  const [a,b]=[0,44].map(t=>readFileSync(path("lab/"+folder+"/"+view+"-"+t+style+".webp")));
  assert.equal(a.equals(b),view==="front");
  for(const data of [a,b])assert.equal(data.toString("ascii",8,12),"WEBP");
}
const seed=0x2dc5af,columns=fig.slice(5,new Strata.Recipe(seed,true));
assert.equal(fig.zAt(67),-4.75);
assert.equal(fig.crossings(columns[67]).length,6);
for(const col of columns)assert.equal(fig.crossings(col).length%2,0);
assert.equal(fig.cell(.6).t,.25);
assert.equal(fig.cell(-.6).t,null);
for(let n=-12;n<=20;n++)assert.doesNotMatch(fig.cell(n/20).svg,/NaN|undefined|Infinity/);
const engine=["afterglance/vendor/three.r170.min.js","afterglance/field.js","afterglance/surface.js"].map(read).join("\n");
const {THREE:T,Manifold:World}=runInNewContext(engine+
  "\nconst Stone={material:()=>new THREE.MeshBasicMaterial()}; ({THREE,Manifold})");
const world=new World(new T.Scene(),seed),camera=new T.PerspectiveCamera(66,16/9,.04,26);
const original=fig.slice(0,new Strata.Recipe(seed,true)),candidate=fig.slice(0,world.recipe);
const initial=world.field.slice();
camera.position.set(0,world.ground+1.62,0);
world.cooldown=1; // update the camera planes only, then place the illustrated brush
let checked=0;
for(const [angle,prior,strength] of [[-20,false,.95],[-20,true,.95],[75,true,.5],[-75,false,.8],[38,true,0]]){
  world.field.set(initial);
  for(const pitch of [prior?38:angle,angle]){
    camera.rotation.x=pitch*Math.PI/180;
    world.update(camera,0);
  }
  world.stroke(camera.position,0,3.75,0,9,8.25,strength);
  const drawing=fig.brush(original,candidate,angle,prior,strength);
  let writes=0;
  drawing.cols.forEach((col,i)=>{
    const start=World.metrics.offset(-world.ox,fig.zAt(i)/Strata.step-world.oz);
    col.forEach((v,j)=>{
      const actual=world.field[start+j];
      assert.ok(Math.abs(v-actual)<1e-6,"Slice and game differ at "+[angle,prior,i,j]);
      if(actual!==initial[start+j])writes++;
      checked++;
    });
  });
  assert.equal(drawing.writes,writes);
}
console.log("Passed: "+report.series.length*8+" comparison plates, 97 vertical profiles, 33 cell settings and "+checked+" field samples checked against the game.");
const library=api.binderyReport,reading=library.markup(report.comparison("bindery"));
for(const [id] of library.items)assert.ok(reading.includes('id="fold-'+id+'"'));
for(const [,link] of reading.matchAll(/href="(afterglance\/[^"]+)"/g))assert.ok(existsSync(path(link.split("?")[0])),link);
const section=library.planDrawing();
for(const phase of [0,1,2])assert.doesNotMatch(section(phase),/undefined|NaN|Infinity/);
for(const fixed of [false,true]){
  const flight=library.stairData(fixed);
  for(let i=1;i<=18;i++){
    const step=library.drawing(flight,i);
    assert.doesNotMatch(step.svg+step.note,/undefined|NaN|Infinity/);
    if(fixed||i===6)assert.equal(step.hit,false);
    if(i===7)assert.equal(step.hit,!fixed);
  }
}
console.log("Passed: 3 library plan states and 36 stair sections.");
const rooms=api.roomsReport,roomArticle=rooms.markup(report.comparison("rooms"));
assert(read("index.html").includes('data-route="report" href="#report/wing"'));
assert.equal(report.series.length,5);
const unique=new Set();
for(const entry of report.series)for(const [id] of entry.items){
  assert(!unique.has(id));unique.add(id);
}
for(const [id] of rooms.items)assert.ok(roomArticle.includes('id="fold-'+id+'"'));
for(const [,link] of roomArticle.matchAll(/href="(afterglance\/[^"]+)"/g))assert.ok(existsSync(path(link.split("?")[0])),link);
const replay=rooms.replay();
assert.equal(replay.frames.length,9);
assert.equal(replay.frames[4].attempt,13);
assert.equal(replay.frames[6].s.rs.length,22);
for(let i=0;i<=8;i++)for(let deg=0;deg<=360;deg+=5){
  const frame=rooms.review(replay,i,deg);
  assert.doesNotMatch(frame.note,/undefined|NaN/);
  if(!deg)assert(!frame.blocked);
  if(i===4&&deg===180)assert(frame.blocked);
  assert(api.RoomMap.wedge(frame.s.outer,frame.g).length>=3);
}
for(const idx of [7,10,13]){
  const move=replay.offers[idx].move;
  for(let t=0;t<=200;t++){
    const {svg,note,p}=rooms.chart(move,t/100);
    assert.doesNotMatch(svg+note,/undefined|NaN|Infinity/);
    if(t===66)assert.equal(p,move.prob);
    if(idx===7&&t===60)assert(p<move.u);
  }
}
console.log("Passed: 657 view decisions and 603 temperature settings on recorded proposals.");
const wing=report.series.find(s=>s.folder==="wing");
const wingArticle=wing.markup(report.comparison("wing"));
for(const [id] of wing.items)assert(wingArticle.includes('id="fold-'+id+'"'));
for(const [,link] of wingArticle.matchAll(/href="(afterglance\/[^"]+)"/g))assert(existsSync(path(link.split("?")[0])),link);
assert.doesNotMatch(wingArticle,/undefined|NaN|Infinity/);
assert(wing.bays(49,0,false).count[2]>0&&wing.bays(49,0,false).count[0]>0);
for(let a=0;a<=88;a+=2)for(let b=-70;b<=70;b+=5){
  const x=wing.bays(a,b,false),y=wing.bays(a,b,true);
  for(const z of [x,y]){
    assert.doesNotMatch(z.svg,/undefined|NaN|Infinity/);
    assert.equal(z.count.reduce((s,n)=>s+n,0),15);
  }
  assert.equal(y.count[0],x.count[0]);assert(y.count[2]<=x.count[2]);
}
console.log("Passed: 2,610 shelf views including previous-frame protection.");
const home=report.series.find(s=>s.folder==="home");
const homeArticle=home.markup(report.comparison("home"));
for(const [id] of home.items)assert(homeArticle.includes('id="fold-'+id+'"'));
for(const [,link] of homeArticle.matchAll(/href="(afterglance\/[^"]+)"/g))assert(existsSync(path(link.split("?")[0])),link);
assert.doesNotMatch(homeArticle,/undefined|NaN|Infinity/);
const recorded=home.replay();
assert.equal(recorded.count,9);
assert.equal(recorded.move.verdict,"occluded");
assert.equal(recorded.move.op,"inhabit");
assert.equal(recorded.move.change.gone[0].kind,"sofa");
assert.equal(recorded.move.change.born[0].kind,"sink");
for(const k of [0,1,2,3])for(let cm=0;cm<=220;cm++){
  const {svg,note,verdict}=home.silhouette(k,cm);
  assert.doesNotMatch(svg+note,/NaN|undefined|Infinity/);
  if(cm===0)assert.equal(verdict,k%2?"visible":"occluded");
  if(cm===220)assert.equal(verdict,k<2?"occluded":"visible");
}
const drafts=home.layouts();
for(const [i,d] of drafts.entries()){
  const {svg,costs,note}=home.plan(drafts,i);
  assert.doesNotMatch(svg+costs+note,/NaN|undefined|Infinity/);
  assert.equal(note.includes("最低"),i===5);
  assert(d.list.some(o=>o.kind==="sofa")&&d.list.some(o=>o.kind==="tea"));
}
console.log("Passed: fourth-round occlusion replay, 884 projection settings and six room layouts.");
