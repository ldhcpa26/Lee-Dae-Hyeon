"use strict";

window.FolioGames = (() => {
  const W=900, H=500;
  const tau=2*Math.PI;
  const columns=11, rows=6, station={x:1,y:4};
  const grid=["###########","...........",".###.####..",".###.####..","...........","###########"];
  const deltas={up:[0,-1],left:[-1,0],down:[0,1],right:[1,0]};
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const point=(x,y)=>[75+x*75,73+y*70];
  const canDrive=(x,y)=>grid[y]?.[x]===".";
  function random(seed){
    let state=seed;
    return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  }
  function rect(c,x,y,w,h,r,fill,stroke){
    c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}
  }
  function ellipse(c,x,y,rx,ry,fill,stroke){
    c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,tau);
    if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}
  }
  function path(c,pts,fill,stroke){
    c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(fill){c.closePath();c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}
  }
  function label(c,txt,x,y,size,color,align="center"){
    c.font="600 "+size+"px Inter, sans-serif";c.textAlign=align;c.textBaseline="middle";c.fillStyle=color;c.fillText(txt,x,y);
  }
  function newLayer(draw){
    const canvas=document.createElement("canvas");canvas.width=W*1.5;canvas.height=H*1.5;
    const c=canvas.getContext("2d");c.scale(1.5,1.5);draw(c);return canvas;
  }
  function view(canvas,draw){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio||1,2);
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    const c=canvas.getContext("2d");if(!c)return;
    c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);c.clearRect(0,0,W,H);c.save();draw(c);c.restore();
  }
  function shortest(from,to){
    const queue=[{...from,trail:[from]}],seen=new Set([from.x+","+from.y]);
    for(let i=0;i<queue.length;i++){
      const curr=queue[i];if(curr.x===to.x&&curr.y===to.y)return curr.trail;
      for(const [dx,dy] of [deltas.right,deltas.up,deltas.left,deltas.down]){
        const x=curr.x+dx,y=curr.y+dy,key=x+","+y;
        if(canDrive(x,y)&&!seen.has(key)){seen.add(key);queue.push({x,y,trail:curr.trail.concat({x,y})});}
      }
    }
    return [];
  }

  let parkingBase;
  function car(c,x,y,body,reverse=false){
    c.save();c.translate(x,y);if(reverse)c.rotate(Math.PI);
    rect(c,-17,-25,37,56,8,"#233637");rect(c,-15.8,-28,31.6,55,8,body);
    rect(c,-13,-24,26,8,4,"rgba(248,255,248,.1)");
    path(c,[[-12,-11],[-9,-17],[9,-17],[12,-11],[11,-6],[-11,-6]],"#22343c");
    rect(c,-10.6,-5.5,21.2,15,3,body);path(c,[[-11,11],[11,11],[9,17],[-9,17]],"#2c4146");
    rect(c,-13,-26,6,2,1,"#e0e3c9");rect(c,7,-26,6,2,1,"#e0e3c9");rect(c,-13,23,5,2,1,"#c57463");rect(c,8,23,5,2,1,"#c57463");
    rect(c,-18,-8,4.5,5,1.5,body);rect(c,13.5,-8,4.5,5,1.5,body);c.restore();
  }
  function tree(c,x,y,seed){
    const rand=random(seed);ellipse(c,x+4,y+5,21,18,"#293f3b");
    for(let i=0;i<15;i++){
      const angle=rand()*tau,rad=rand()*13;ellipse(c,x+Math.cos(angle)*rad,y+Math.sin(angle)*rad,8+rand()*5,7+rand()*5,["#697e60","#81916d","#586f58","#788a64"][i%4]);
    }
  }
  function lot(c){
    c.fillStyle="#364c50";c.fillRect(0,0,W,H);const rand=random(993);
    for(let i=0;i<9900;i++){c.fillStyle=i%2?"rgba(184,206,191,.10)":"rgba(14,32,37,.13)";c.fillRect(rand()*W,rand()*H,rand()*1.4+.5,rand()+.5);}
    c.lineWidth=1.8;rect(c,30,30,840,440,12,null,"#a0aba1");
    const muted=["#879e9a","#748b8f","#b2a589","#91a3a9","#9f9684","#78938f"];
    for(let y=0;y<rows;y++){
      for(let x=0;x<columns;x++){
        if(canDrive(x,y))continue;
        const [px,py]=point(x,y);c.lineWidth=1.6;
        const edge=y===0||y===2?-1:1;path(c,[[px-30,py-edge*29],[px-30,py+edge*29],[px+30,py+edge*29],[px+30,py-edge*29]],null,"#a6b3a6");
        if(y===0&&[3,6,8].includes(x))continue;
        if(y===5&&x===station.x)continue;
        if((x===1&&y===2)||(x===7&&y===3)||(x===10&&y===0)||(x===0&&y===5)){
          rect(c,px-22,py-26,44,52,10,"#8a9d8a");tree(c,px,py,552+x*13+y);continue;
        }
        if((x+y*2)%5!==0)car(c,px,py,muted[(x*5+y*3)%muted.length],edge===1);
      }
    }
    for(const y of [1,4]){
      c.lineWidth=1.2;c.setLineDash([12,14]);path(c,[[49,point(0,y)[1]],[854,point(0,y)[1]]],null,"rgba(193,206,191,.40)");c.setLineDash([]);
    }
    for(const x of [0,4,9]){
      c.setLineDash([12,14]);c.lineWidth=1;path(c,[[point(x,0)[0],187],[point(x,0)[0],307]],null,"rgba(193,206,191,.40)");c.setLineDash([]);
    }
    const [sx,sy]=point(station.x,5);rect(c,sx-29,sy-28,58,55,6,"#213b3c","#8fbeb3");
    for(let i=0;i<3;i++)rect(c,sx-21+i*15,sy-20,11,20,2,"#67817e");label(c,"DOCK",sx,sy+12,10,"#c5e6d0");
  }
  function scooter(c,x,y,facing){
    c.save();c.translate(x,y);c.rotate({right:Math.PI*.5,left:-Math.PI*.5,down:Math.PI,up:0}[facing]||0);
    rect(c,-10,-12,22,34,5,"rgba(9,23,29,.5)");
    for(const s of [-1,1])for(const v of [-12,12])rect(c,s*9-2,v-4,5,9,2,"#13242a");
    rect(c,-8,-14,16,32,4,"#172a32","#90a8a6");rect(c,-3,-14,6,17,2,"#48bfb9");rect(c,-14,-15,28,4,2,"#c1d1c4");ellipse(c,0,3,7,8,"#cbdac8");ellipse(c,-1,1,6,6,"#85c3b8");
    c.restore();
  }
  function garage(canvas,state){
    if(!parkingBase)parkingBase=newLayer(lot);
    view(canvas,c=>{
      c.drawImage(parkingBase,0,0,W,H);
      const goal=state.goal,target=state.returning?station:goal;
      const [tx,ty]=point(target.x,target.y),[carX,carY]=point(goal.x,0);
      for(const col of [3,6,8])if(col!==goal.x)car(c,...point(col,0),col===6?"#9caaa6":"#9e9991");
      car(c,carX,carY,"#d3dc82");label(c,"EV",carX,carY+4,8,"#283c37");
      const route=state.route||[],lineColor=state.returning?"#c6e88f":"#75ded6";
      if(route.length>1){
        c.lineJoin="round";c.lineCap="round";c.lineWidth=5;c.setLineDash(state.returning?[8,10]:[]);
        path(c,route.map(p=>point(p.x,p.y)),null,lineColor);c.setLineDash([]);
      }
      c.lineWidth=2.2;ellipse(c,tx,ty,24,24,null,lineColor);ellipse(c,tx,ty,18,18,null,lineColor);
      const [sx,sy]=point(state.pos.x,state.pos.y);
      scooter(c,sx,sy,state.facing);
      if(state.connected){
        c.lineWidth=4;c.lineCap="round";c.beginPath();c.moveTo(sx+4,sy-8);c.bezierCurveTo(sx+39,sy-1,carX+33,carY+29,carX+15,carY+19);c.strokeStyle="#d5ed8e";c.stroke();
        ellipse(c,carX+15,carY+19,3,3,"#e9fda5");
      }
      if(state.charge>0){
        rect(c,carX-21,carY-40,42,5,2,"#253b37");rect(c,carX-21,carY-40,42*state.charge,5,2,"#dcf49a");
      }
    });
  }
  return {W,H,station,deltas,canDrive,point,shortest,garage,clamp};
})();
