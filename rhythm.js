"use strict";

const legacyChapters = new Set(["index", "carmeal", "hygge", "film", "about", "service", "senses"]);
function followChapter() {
  if (legacyChapters.has(location.hash.slice(1))) location.replace("work.html" + location.hash);
}
followChapter();
window.addEventListener("hashchange", followChapter);

const el = id => document.getElementById(id);
const bench = el("surface");
const ribbon = el("ribbon");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const ink = "#26378c";
const storageKey = "go-stop.tape.v2";
const records = [];
let selected = null;
let running = false;
let since = 0;
let startAt = 65;
let head = startAt;
let activePointer = null;
let frameId = 0;
let lastPaint = 0;
let tearBegan = -Infinity;
let tearFrame = 0;

const scenes = [
  {until:2.5, project:"HYGGE", title:"손끝이 잠깐 멈출 때", text:"물결 받침 위에서 손끝이 쉴 자리를 찾습니다.", image:"hygge-hand", alt:"손바닥에 쥔 휘게 오브제", link:"work.html#senses", action:"휘게의 세 가지 감각 보기"},
  {until:6, project:"CARMEAL", title:"이동이 충전으로 바뀌는 순간", text:"차 옆에 멈춘 카밀의 발판에서 충전선을 꺼냅니다.", image:"route-charge", alt:"차량 충전구에 연결된 케이블", link:"work.html?scene=charge#film", action:"충전 장면 보기"},
  {until:Infinity, project:"CARMEAL", title:"다시 출발하기까지", text:"스테이션에서 차까지, 충전을 마치고 다시 돌아오는 여정입니다.", image:"carmeal-process", alt:"카밀 스테이션과 주행 및 충전 장면", link:"work.html#service", action:"카밀의 사용 과정 보기"}
];

// Draw one continuous print in tape coordinates. The reel, proof, history and PNG all use the same ink.
const lengthOfMotif = 360;
const curves = [
  [[43,0,54,-3,81,-8],[118,-12,135,-35,116,-33],[90,-32,85,13,114,15],[142,17,173,-19,181,-29],[199,-61,135,-11,158,5],[188,23,224,-9,244,-7],[296,-3,311,0,360,0]],
  [[42,0,72,-2,116,-17],[153,-30,195,-26,225,-13],[262,1,311,2,360,0]],
  [[55,0,85,-3,116,-14],[158,-34,150,-43,135,-37],[111,-26,116,11,147,8],[182,5,199,-16,224,-16],[264,-16,295,0,360,0]],
  [[50,0,79,10,104,8],[142,6,167,-9,183,-7],[201,-4,210,9,194,15],[167,24,158,-16,192,-26],[224,-36,249,21,271,14],[299,4,321,0,360,0]],
  [[61,0,79,-2,112,-5],[158,-13,197,-3,251,1],[292,2,322,0,360,0]]
];
function inkShape(segments, motif) {
  let x0 = 0, y0 = 0;
  const left = [], right = [];
  segments.forEach(([x1,y1,x2,y2,x3,y3], segment) => {
    for (let step=0; step<=28; step++) {
      if (segment && !step) continue;
      const t=step/28, s=1-t;
      const x=s*s*s*x0+3*s*s*t*x1+3*s*t*t*x2+t*t*t*x3;
      const y=s*s*s*y0+3*s*s*t*y1+3*s*t*t*y2+t*t*t*y3;
      const dx=s*s*(x1-x0)+2*s*t*(x2-x1)+t*t*(x3-x2);
      const dy=s*s*(y1-y0)+2*s*t*(y2-y1)+t*t*(y3-y2);
      const norm=Math.hypot(dx,dy)||1;
      const envelope=Math.sin(Math.PI*Math.min(1,Math.max(0,x/lengthOfMotif)))**2;
      const pressure=.50+envelope*(.46+1.05*(.5+.5*Math.sin(x*.043+motif+y*.035)));
      left.push([x-dy/norm*pressure,y+dx/norm*pressure]);
      right.push([x+dy/norm*pressure,y-dx/norm*pressure]);
    }
    x0=x3; y0=y3;
  });
  const shape=new Path2D();
  left.concat(right.reverse()).forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
  shape.closePath();
  return shape;
}
const motifs=curves.map(inkShape);
const grain=document.createElement("canvas");
grain.width=grain.height=96;
const grainCtx=grain.getContext("2d");
if (grainCtx) {
  const noise=grainCtx.createImageData(96,96);
  let seed=1781;
  for(let p=0;p<noise.data.length;p+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const value=(seed/4294967296-.5)*15;
    noise.data[p]=239+value;
    noise.data[p+1]=230+value;
    noise.data[p+2]=209+value;
    noise.data[p+3]=255;
  }
  grainCtx.putImageData(noise,0,0);
}
function paintInk(ctx, from, to, x, y, scale) {
  const first=Math.floor(from/lengthOfMotif);
  const last=Math.floor(to/lengthOfMotif);
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  ctx.fillStyle=ink;
  for(let i=first;i<=last;i++){
    ctx.save();
    ctx.translate(i*lengthOfMotif-from,0);
    ctx.fill(motifs[((i%motifs.length)+motifs.length)%motifs.length]);
    ctx.restore();
  }
  ctx.restore();
}
function tornOffset(step, seed) {
  return Math.sin(step*31.4+seed)*1.5 + Math.sin(step*2.17+seed*.32)*1.9;
}
function drawPaper(ctx, x, y, width, height, from, to, torn) {
  const scale=width/(to-from);
  const path=new Path2D();
  path.moveTo(x,y);
  path.lineTo(x+width,y);
  for(let i=1;i<=20;i++) path.lineTo(x+width+(torn?tornOffset(i,to)*height/95:0),y+height*i/20);
  path.lineTo(x,y+height);
  for(let i=19;i>=0;i--) path.lineTo(x+(torn?tornOffset(i,from)*height/95:0),y+height*i/20);
  path.closePath();
  ctx.save();
  ctx.shadowColor="rgba(45,35,18,.18)";
  ctx.shadowBlur=height*.075;
  ctx.shadowOffsetY=height*.045;
  ctx.fillStyle="#efe6d1";
  ctx.fill(path);
  ctx.restore();
  ctx.save();
  ctx.clip(path);
  ctx.fillStyle=ctx.createPattern(grain,"repeat")||"#efe6d1";
  ctx.fillRect(x-height*.1,y,width+height*.2,height);
  paintInk(ctx,from,to,x,y+height*.56,scale);
  ctx.restore();
}
function prepareCanvas(canvas) {
  const w=canvas.clientWidth, h=canvas.clientHeight;
  if (!w || !h) return null;
  const dpr=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  }
  const ctx=canvas.getContext("2d");
  if(!ctx)return null;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,w,h);
  return {ctx,w,h};
}
function paintReel(){
  const box=prepareCanvas(ribbon);
  if(!box)return;
  const {ctx,w,h}=box;
  const scale=Math.min(1.3,h/205);
  const cut=w*.73, left=head-cut/scale, top=h*.5-48*scale;
  if(!selected){
    drawPaper(ctx,-4,top,w+8,96*scale,left-4/scale,left+(w+4)/scale,false);
    return;
  }
  // Clip the two ends at the same print coordinate, then lift the cut piece away.
  const progress=reducedMotion.matches?1:Math.min(1,(performance.now()-tearBegan)/360);
  const lift=1-(1-progress)**3;
  const visibleStart=Math.max(selected.start,left-20/scale);
  const pieceWidth=(head-visibleStart)*scale;
  drawPaper(ctx,cut,top,w-cut+5,96*scale,head,left+(w+5)/scale,true);
  ctx.save();
  ctx.translate(cut-9*lift,top-3*lift);
  ctx.rotate(-.008*lift);
  drawPaper(ctx,-pieceWidth,0,pieceWidth,96*scale,visibleStart,head,true);
  ctx.restore();
}
function paintProof(record) {
  const box=prepareCanvas(el("piece"));
  if(!box)return;
  const {ctx,w,h}=box;
  const length=record.end-record.start;
  const scale=Math.min((w-20)/length,(h-12)/96);
  drawPaper(ctx,(w-length*scale)/2,(h-96*scale)/2,length*scale,96*scale,record.start,record.end,true);
}
function timecode(seconds) {
  const tenths=Math.floor(seconds*10);
  return String(Math.floor(tenths/600)).padStart(2,"0")+":"+String(Math.floor(tenths/10)%60).padStart(2,"0")+"."+tenths%10;
}
// A short exposed tab makes the first cut usable. Long pulls slow, without resetting the print.
function lengthAt(seconds) {return 74+690*Math.log1p(seconds/6);}
function frame(now) {
  if(!running)return;
  const elapsed=(now-since)/1000;
  head=startAt+lengthAt(elapsed);
  if(now-lastPaint>=(reducedMotion.matches?200:24)){
    if(!reducedMotion.matches)paintReel();
    el("clock").textContent=timecode(elapsed);
    lastPaint=now;
  }
  frameId=requestAnimationFrame(frame);
}
function setMode(mode){
  bench.dataset.state=mode;
  el("art-state").textContent=mode.toUpperCase();
  el("switch").setAttribute("aria-pressed",String(mode==="go"));
  el("switch").lastElementChild.textContent=mode==="go"?"STOP · 뜯기":"GO · 풀기";
}
function start(){
  if(running)return;
  startAt=records.length?records.at(-1).end:65;
  head=startAt+lengthAt(0);
  since=performance.now();lastPaint=0;running=true;selected=null;
  setMode("go");
  el("clock").textContent=timecode(0);
  el("result").hidden=true;
  el("announcement").textContent="테이프가 풀립니다. 멈추면 이 구간이 한 조각으로 남아요.";
  el("stops").querySelectorAll("button").forEach(b=>{b.disabled=true;b.setAttribute("aria-pressed","false");});
  paintReel();
  frameId=requestAnimationFrame(frame);
}
function selectRecord(record, animateCut=false){
  cancelAnimationFrame(tearFrame);
  tearBegan=animateCut && !reducedMotion.matches?performance.now():-Infinity;
  selected=record;head=record.end;
  setMode("stop");
  el("clock").textContent=timecode(record.seconds);
  const scene=scenes.find(s=>record.seconds<s.until);
  el("scene-context").textContent=scene.project;
  el("scene-title").textContent=scene.title;
  el("scene-note").textContent=scene.text;
  el("scene-img").src="assets/"+scene.image+".webp";
  el("scene-img").alt=scene.alt;
  el("scene-link").href=scene.link;
  el("scene-link").textContent=scene.action;
  el("piece-name").textContent=record.number+"번 조각 · "+record.seconds.toFixed(1)+"초";
  el("result").hidden=false;
  el("stops").querySelectorAll("button").forEach(b=>{b.disabled=false;b.setAttribute("aria-pressed",String(Number(b.dataset.number)===record.number));});
  paintReel();paintProof(record);
  if(animateCut && !reducedMotion.matches){
    const finishCut=()=>{
      if(selected!==record)return;
      paintReel();
      if(performance.now()-tearBegan<360)tearFrame=requestAnimationFrame(finishCut);
    };
    tearFrame=requestAnimationFrame(finishCut);
  }
  el("announcement").textContent=el("piece-name").textContent+". 아래에서 조각을 이미지로 저장할 수 있어요.";
}
function appendRecord(record) {
  records.push(record);
  const item=document.createElement("li");
  const button=document.createElement("button");
  button.className="trace";button.type="button";button.dataset.number=record.number;
  button.setAttribute("aria-label",record.number+"번 조각, "+record.seconds.toFixed(1)+"초. 다시 보기");
  const thumb=document.createElement("canvas");
  thumb.width=64;thumb.height=32;thumb.setAttribute("aria-hidden","true");
  const ctx=thumb.getContext("2d");
  if(ctx)paintInk(ctx,record.start,record.end,0,18,64/(record.end-record.start));
  button.append(thumb,document.createTextNode(record.seconds.toFixed(1)+" s"));
  button.addEventListener("click",()=>selectRecord(record));
  item.append(button);el("stops").append(item);
  if(records.length>8){records.shift();el("stops").firstElementChild.remove();}
  el("empty").hidden=true;
  el("count").textContent=record.number+"회";
}
function stop(){
  if(!running)return;
  running=false;cancelAnimationFrame(frameId);
  const seconds=Math.max(0,(performance.now()-since)/1000);
  const record={number:(records.at(-1)?.number||0)+1,seconds,start:startAt,end:startAt+lengthAt(seconds)};
  appendRecord(record);selectRecord(record,true);
  try{sessionStorage.setItem(storageKey,JSON.stringify(records));}catch{}
}
function toggle(){if(running)stop();else start();}
el("switch").addEventListener("click",toggle);
el("begin").addEventListener("click",event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  el("experience").scrollIntoView({block:"start",behavior:"instant"});
  el("switch").focus({preventScroll:true});
  start();
});
window.addEventListener("keydown",event=>{
  if(event.code!=="Space"||event.altKey||event.ctrlKey||event.metaKey||event.target.closest("a,button,input,textarea,[contenteditable=true]"))return;
  event.preventDefault();
  if(!event.repeat)toggle();
});
bench.addEventListener("pointerdown",event=>{
  if(event.button!==0||activePointer!==null)return;
  activePointer=event.pointerId;bench.setPointerCapture(event.pointerId);start();
});
function finishPointer(event){
  if(event.pointerId!==activePointer)return;
  activePointer=null;stop();
}
for(const name of ["pointerup","pointercancel","lostpointercapture"])bench.addEventListener(name,finishPointer);
document.addEventListener("visibilitychange",()=>{if(document.hidden && running){activePointer=null;stop();}});
el("download").addEventListener("click",()=>{
  const record=selected;
  if(!record)return;
  const length=record.end-record.start;
  const scale=Math.min(3,3000/length);
  const pad=Math.max(6,Math.ceil(scale*6));
  const out=document.createElement("canvas");
  out.width=Math.ceil(length*scale)+2*pad;
  out.height=Math.ceil(96*scale)+2*pad;
  const ctx=out.getContext("2d");
  if(!ctx)return;
  drawPaper(ctx,pad,pad,length*scale,96*scale,record.start,record.end,true);
  out.toBlob(blob=>{
    if(!blob){el("announcement").textContent="이미지를 만들 수 없어요. 다시 시도해 주세요.";return;}
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=url;a.download="go-stop-tape-"+record.number+".png";document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  },"image/png");
});
function restore(){
  try{
    const tape=sessionStorage.getItem(storageKey);
    const list=JSON.parse(tape||sessionStorage.getItem("go-stop.rhythm.v1")||"[]");
    if(!Array.isArray(list))return;
    let cursor=65;
    for(const item of list.slice(-8)){
      if(!item||!Number.isSafeInteger(item.number)||item.number<=(records.at(-1)?.number||0)||!Number.isFinite(item.seconds)||item.seconds<0)continue;
      const start=tape?item.start:cursor,end=tape?item.end:start+lengthAt(item.seconds);
      if(![start,end].every(Number.isFinite)||start<0||end<=start||end-start>100000||end>Number.MAX_SAFE_INTEGER/2)continue;
      appendRecord({number:item.number,seconds:item.seconds,start,end});
      cursor=end;
    }
    if(records.length)selectRecord(records.at(-1));
  }catch{}
}
function resize(){paintReel();if(selected)paintProof(selected);}
window.addEventListener("resize",resize);
restore();resize();
