"use strict";
const chapters=new Set(["index","carmeal","hygge","film","about","service","senses"]);
function restoreLink(){
  const hash=location.hash.slice(1);
  if(chapters.has(hash))location.replace("work.html"+location.search+location.hash);
  else if(hash==="experience")location.replace("tape.html#experience");
}
restoreLink();window.addEventListener("hashchange",restoreLink);
function previews(){
  const art=window.FolioGames;
  const pos={x:4,y:3},goal={x:8,y:1};
  art.garage(document.getElementById("garage-preview"),{pos,goal,facing:"up",route:art.shortest(pos,goal)});
}
window.addEventListener("resize",previews);previews();
