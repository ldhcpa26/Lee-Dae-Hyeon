"use strict";
(() => {
  const art=window.FolioGames, canvas=document.getElementById("garage");
  const action=document.getElementById("drive-action"), caption=document.getElementById("drive-status"), hint=document.getElementById("drive-tip"), badge=document.getElementById("mission");
  const buttons=[...document.querySelectorAll("[data-dir]")];
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const goals=[8,3,6],keys={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
  let trip=0,phase,pos,goal,facing,route,charge,frameId=0,walk=null,held=null,repeat=0,chargingAt=null,chargeTime=0;
  const equal=(a,b)=>a.x===b.x&&a.y===b.y;
  const driving=()=>phase==="out"||phase==="back";
  const target=()=>phase==="back"||phase==="dock"||phase==="done"?art.station:goal;
  const states={
    rent:["대여 준비","스테이션에서 출발해요","카밀을 대여하면 내 차까지 가는 길이 표시돼요.","카밀 대여하기"],
    out:["차량으로 이동","연두색 차량까지 운전하세요","방향키·WASD 또는 화면의 방향 버튼으로 민트색 실선을 따라가세요.",null],
    port:["충전구 도착","충전구 옆에 도착했어요","발판의 케이블을 차량 뒷바퀴 위 충전구에 연결하세요.","케이블 연결"],
    charge:["충전 중","케이블이 연결됐어요","카밀 배터리에서 차량으로 전력을 보내고 있어요.",null],
    unplug:["충전 완료","차량 충전이 끝났어요","케이블을 분리한 뒤 스테이션으로 돌아가세요.","케이블 분리"],
    back:["스테이션으로 복귀","이제 카밀을 반납하러 가요","연두색 점선을 따라 처음 출발한 도킹 공간으로 돌아가세요.",null],
    dock:["스테이션 도착","도킹 공간에 도착했어요","카밀을 도킹하면 다음 사용자를 위한 충전이 시작돼요.","도킹하고 반납"],
    done:["반납 완료","한 바퀴를 마쳤어요.","카밀이 스테이션에서 다음 주행을 준비합니다.","다른 차로 다시 주행"]
  };
  function clearHold(){held=null;clearTimeout(repeat);repeat=0;}
  function setPhase(next){
    phase=next;const [label,title,desc,cta]=states[phase];
    badge.textContent=label;caption.textContent=title;hint.textContent=desc;
    action.hidden=!cta;if(cta)action.textContent=cta;
    buttons.forEach(b=>b.disabled=!driving());
    if(!driving())clearHold();
    if((next==="port"||next==="dock"||next==="unplug")&&cta)action.focus({preventScroll:true});
    route=driving()?art.shortest(pos,target()):[];
    draw(performance.now());
  }
  function reset(){
    cancelAnimationFrame(frameId);frameId=0;clearHold();walk=null;charge=0;chargeTime=0;chargingAt=null;
    pos={...art.station};goal={x:goals[trip%goals.length],y:1};facing="up";setPhase("rent");
  }
  function draw(now){
    let shown=pos;
    if(walk){
      const t=reduce.matches?1:art.clamp((now-walk.at)/145,0,1);
      shown={x:walk.from.x+(pos.x-walk.from.x)*t,y:walk.from.y+(pos.y-walk.from.y)*t};
      if(t===1)walk=null;
    }
    const returning=phase==="back"||phase==="dock"||phase==="done";
    art.garage(canvas,{pos:shown,goal,facing,returning,route,charge,connected:phase==="charge"||phase==="unplug"});
  }
  function animate(now){
    frameId=0;
    if(phase==="charge"){
      if(chargingAt!==null)chargeTime+=Math.max(0,now-chargingAt);
      chargingAt=now;charge=Math.min(1,chargeTime/1900);badge.textContent="차량 충전 "+Math.floor(charge*100)+"%";
      if(charge===1)setPhase("unplug");
    }
    draw(now);
    if(walk||phase==="charge")schedule();
  }
  function schedule(){if(!frameId&&!document.hidden)frameId=requestAnimationFrame(animate);}
  function move(direction){
    if(!driving())return;
    facing=direction;const [dx,dy]=art.deltas[direction],next={x:pos.x+dx,y:pos.y+dy};
    if(!art.canDrive(next.x,next.y)){
      hint.textContent="이쪽은 주차 구역이에요. 차로를 따라 방향을 바꿔 보세요.";
      draw(performance.now());return;
    }
    const now=performance.now();
    walk={from:{...pos},at:now};pos=next;
    if(equal(pos,target()))setPhase(phase==="out"?"port":"dock");
    else{route=art.shortest(pos,target());hint.textContent=states[phase][2];draw(now);}
    schedule();
  }
  function activate(){
    switch(phase){
      case "rent":setPhase("out");canvas.focus({preventScroll:true});break;
      case "port":chargeTime=0;chargingAt=performance.now();setPhase("charge");schedule();break;
      case "unplug":setPhase("back");canvas.focus({preventScroll:true});break;
      case "dock":setPhase("done");break;
      case "done":trip++;reset();break;
    }
  }
  action.addEventListener("click",activate);
  buttons.forEach(b=>{
    b.addEventListener("click",event=>{if(event.detail===0)move(b.dataset.dir);});
    b.addEventListener("pointerdown",event=>{
      if(event.button!==0||!driving()||held!==null)return;
      held=event.pointerId;b.setPointerCapture(held);
      const direction=b.dataset.dir;move(direction);
      function again(){if(held===null||!driving())return;move(direction);if(held!==null)repeat=setTimeout(again,170);}
      if(held!==null)repeat=setTimeout(again,340);
    });
    for(const type of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(type,event=>{if(event.pointerId===held)clearHold();});
  });
  let lastKey=0;
  document.addEventListener("keydown",event=>{
    if(event.ctrlKey||event.altKey||event.metaKey)return;
    const dir=keys[event.key]||keys[event.key.toLowerCase()];if(!dir||!driving())return;
    event.preventDefault();const now=performance.now();if(event.repeat&&now-lastKey<145)return;lastKey=now;move(dir);
  });
  let swipe=null;
  canvas.addEventListener("pointerdown",event=>{
    if(event.button!==0||!driving()||swipe)return;
    swipe={id:event.pointerId,x:event.clientX,y:event.clientY};canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointerup",event=>{
    if(!swipe||swipe.id!==event.pointerId)return;
    const dx=event.clientX-swipe.x,dy=event.clientY-swipe.y;swipe=null;
    if(Math.max(Math.abs(dx),Math.abs(dy))>12)move(Math.abs(dx)>Math.abs(dy)?dx>0?"right":"left":dy>0?"down":"up");
  });
  canvas.addEventListener("pointercancel",()=>{swipe=null;});
  window.addEventListener("blur",clearHold);
  window.addEventListener("resize",()=>draw(performance.now()));
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){clearHold();swipe=null;cancelAnimationFrame(frameId);frameId=0;chargingAt=null;}
    else if(phase==="charge"||walk)schedule();
  });
  reset();
})();
