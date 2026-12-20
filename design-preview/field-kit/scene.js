"use strict";
const get = selector => document.querySelector(selector);
const stage = get("#stage"), range = get("input"), target = get("#target");
const canvas = get("canvas"), ctx = canvas.getContext("2d");
const tabs = [...document.querySelectorAll("nav button")];
const modes = [get("#first"),get("#second")];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const arcade = get("#place").src;
const positions = [12,22];
let scene = 0, gap = false, zoom = 2, confirmed = false, frame;
const drops = Array.from({length:450},()=>[Math.random(),Math.random(),.55+Math.random()]);
function rain(time){
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0,0,w,h);
  if(scene)return;
  ctx.save();
  ctx.scale(w,h);
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.lineTo(.157,0);
  ctx.lineTo(.061,.35);
  ctx.lineTo(.061,.56);
  ctx.lineTo(.35,1);
  ctx.lineTo(0,1);
  ctx.closePath();

  ctx.clip();
  ctx.fillStyle="#40687c52";
  ctx.fillRect(0,0,1,1);
  for(const [x,y,speed] of drops){
    const col=x*.35;
    const row=(y+time*.00078*speed)%1;
    ctx.fillStyle="rgba(223,243,255,"+speed*.48+")";
    ctx.fillRect(col,row,.00095,.036*speed);

    if(row>.93 && col<.26){
      ctx.beginPath();
      ctx.ellipse(col,.68+y*.3,.012,.003,0,0,Math.PI*2);
      ctx.strokeStyle="#d4edff88";ctx.lineWidth=.0015;ctx.stroke();
    }
  }
  ctx.restore();
  if(gap){
    ctx.save();
    ctx.scale(w,h);
    const light=ctx.createLinearGradient(.49,0,.70,0);
    light.addColorStop(0,"#ccedff00");
    light.addColorStop(.5,"#beeaff44");
    light.addColorStop(1,"#ccedff00");
    ctx.fillStyle=light;
    ctx.fillRect(.49,.167,.21,.64);
    ctx.beginPath();
    ctx.moveTo(.515,.16);ctx.lineTo(.64,.11);
    ctx.lineTo(.685,.132);ctx.lineTo(.55,.192);
    ctx.closePath();
    ctx.fillStyle="#e3f5fc";ctx.shadowBlur=20;ctx.shadowColor="#cceeff";
    ctx.fill();ctx.shadowBlur=0;
    for(const [u,v,s] of drops.slice(0,120)){
      const x=.525+u*.14, t=(v+time*.001*s)%1;
      const top=.184-.052*u,base=.811-.025*u;
      ctx.fillStyle="rgba(219,241,255,"+(.12+.43*Math.sin(Math.PI*u))+")";
      ctx.fillRect(x,top+t*(base-top-.04),.00085,s*.026);
      if(t>.77){
        ctx.beginPath();
        ctx.ellipse(x,base+.065*(v-.5),.004+.06*(t-.77),.004,0,0,Math.PI*2);
        ctx.strokeStyle="rgba(219,241,255,"+2.9*(1-t)+")";
        ctx.lineWidth=.0013;ctx.stroke();
      }
    }
    ctx.restore();
  }
  if(!reduced.matches && !document.hidden)frame=requestAnimationFrame(rain);
}
function paint(){
  cancelAnimationFrame(frame);
  rain(0);
}
function update(){
  const x=positions[scene]/100;
  const y=scene ? .64 : .72+Math.min(.11,x*.32)-Math.max(0,x-.42)*.17;
  const extra=Math.max(0,stage.clientWidth-innerWidth);
  const pan=Math.max(-.5,Math.min(.5,(.48-x)*1.55));
  stage.style.left=(innerWidth/2+extra*pan)+"px";
  target.style.left=x*100+"%";
  target.style.top=y*100+"%";
  range.value=positions[scene];
  let label, hint, action;
  if(scene){
    const w=stage.clientWidth*zoom,h=w*.75;
    const radius=target.clientWidth/2;
    target.style.backgroundSize=w+"px "+h+"px";
    target.style.backgroundPosition=(radius-w*x)+"px "+(radius-h*(.5+(y-.5)/1.2))+"px";
    const entrance=x>=.427 && x<=.49;

    label=confirmed?(entrance?"找到正门":"再看柱后"):zoom+" 倍取景";
    hint=!confirmed?"拖动取景框，找出通向院内的正门":entrance?"石阶接着门洞，透过去还能看见庭院":"这里没有通向院内的正门，沿石阶再找找";
    action=confirmed && entrance?"回到骑楼":"在这里进门";
  }else{
    const outside=x<.27,wet=outside || (gap && x>=.52 && x<.67);
    label=wet?"雨落在这里":"此处干燥";
    hint=outside?"拖动圆环，从街面走到廊下":gap && wet?"柱子还在，是什么让这里淋到了雨？":gap?"移到缺口下方，再试一次":"保持位置，试着把头顶的遮蔽打开";
    action=outside?"移到廊下　→":!gap?"打开缺口":wet?"去陈家祠　→":"移到缺口下";
  }
  get("#target span").textContent=label;
  range.setAttribute("aria-valuetext",label+" "+range.value+"%");
  get("#status").textContent=scene?"陈家祠正门厅 · 实拍":"西关骑楼 · 模拟降雨";
  get("strong").textContent=hint;
  get("#next").textContent=action;
  modes.forEach((button,i)=>button.setAttribute("aria-pressed",String(scene?zoom===i+2:gap===Boolean(i))));
}
function visit(index){
  scene=index;
  get("main").classList.toggle("hall",Boolean(scene));
  get("#place").src=scene?"hall.jpg":arcade;
  get("#place").alt=scene?"陈家祠正门厅实拍":"骑楼街面在左，廊道与铺面在右";
  range.setAttribute("aria-label",scene?"左右取景":"左右测雨");
  modes[0].textContent=scene?"放大两倍":"完整廊顶";
  modes[1].textContent=scene?"放大三倍":"模拟缺口";
  tabs.forEach((button,i)=>button.setAttribute("aria-pressed",String(scene===i)));
  paint();
  update();
}
function move(value){
  positions[scene]=Math.max(scene?16:12,Math.min(81,Math.round(value)));
  confirmed=false;
  update();
}
let origin; function point(event){
  const bounds=origin;
  move(100*(event.clientX-bounds.left)/bounds.width);
}
stage.onpointerdown=event=>{
  event.preventDefault();
  range.focus({preventScroll:true});
  origin=stage.getBoundingClientRect();
  stage.setPointerCapture(event.pointerId);
  point(event);
};
stage.onpointermove=event=>{
  if(stage.hasPointerCapture(event.pointerId))point(event);
};
range.oninput=()=>move(Number(range.value));
tabs.forEach((button,index)=>button.onclick=()=>visit(index));
modes.forEach((button,index)=>button.onclick=()=>{
  if(scene)zoom=index+2;
  else gap=Boolean(index);
  paint();
  update();
});
get("#next").onclick=()=>{
  const x=positions[scene];
  if(scene){
    if(confirmed && x>=43 && x<=49)return visit(0);
    confirmed=true;
    update();
  }else if(x<27 || (gap && (x<52 || x>=67)))move(59);
  else if(!gap)modes[1].click();
  else visit(1);
};
get("#info").onclick=()=>get("dialog").showModal();
new ResizeObserver(()=>{
  canvas.width=stage.clientWidth;
  canvas.height=stage.clientHeight;
  paint();
  update();
}).observe(stage);
document.addEventListener("visibilitychange",paint);
reduced.addEventListener("change",paint);
visit(0);



