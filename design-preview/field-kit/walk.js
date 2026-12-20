import * as T from 'three';
import {build,pillars,edge,opening} from './world.js';

const el=s=>document.querySelector(s);
const canvas=el('canvas');
let renderer;
try{
  renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
}catch(error){
  el('dialog').showModal();
  throw error;
}
renderer.shadowMap.enabled=true;
renderer.shadowMap.autoUpdate=false;
renderer.shadowMap.needsUpdate=true;
renderer.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene();
scene.background=new T.Color(0xd7e5e4);
scene.fog=new T.FogExp2(0xc4d6d4,.061);
const camera=new T.PerspectiveCamera(72,1,.055,70);
const sun=new T.DirectionalLight(0xffebc9,2.3);
sun.position.set(8,19,7);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-17,right:17,bottom:-17,top:17,near:.2,far:50});
sun.shadow.normalBias=.015;
scene.add(sun,new T.HemisphereLight(0xfff9ee,0xd6c5ae,1.65));
const roof=build(scene);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const keys=new Set();
const player={x:0,z:0,yaw:0,pitch:0};
const clamp=T.MathUtils.clamp;
// 雨线、地面提示与廊顶共用同一段坐标。
const wetAt=(x,z)=>x>edge || (!roof.visible && Math.abs(z)<opening);
const pad=el('#pad');
const stick={x:0,y:0,id:null};
let drag=null, stride=0, previous='', lastFrame=0;
const drops=1250, coords=new Float32Array(drops*6);
const geometry=new T.BufferGeometry();
const positions=new T.BufferAttribute(coords,3);
positions.setUsage(T.DynamicDrawUsage);
geometry.setAttribute('position',positions);
const rain=new T.LineSegments(geometry,new T.LineBasicMaterial({
  color:0xe5f8ff,transparent:true,opacity:.46,depthWrite:false
}));
rain.frustumCulled=false;
scene.add(rain);
function seedRain(){
  for(let i=0;i<coords.length;i+=6){
    const inside=i<750;
    coords[i]=coords[i+3]=inside?Math.random()*3.4-1.9:edge+Math.random()*8;
    coords[i+2]=coords[i+5]=inside?(Math.random()*2-1)*opening:Math.random()*34-17;
    coords[i+1]=Math.random()*(inside?3.65:8);
  }
}
function fall(dt){
  for(let i=0;i<coords.length;i+=6){
    const inside=i<750;
    coords[i+1]-=dt*(6.8+i%7*.27);
    if(coords[i+1]<0)coords[i+1]+=inside?3.65:8;
    coords[i+4]=coords[i+1]+.19;
  }
  geometry.setDrawRange(roof.visible?250:0,roof.visible?drops*2-250:drops*2);
  positions.needsUpdate=true;
}
function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(2100000/(w*h))));
  renderer.setSize(w,h,false);
  camera.aspect=w/h;
  camera.fov=w<h?85:72;
  camera.updateProjectionMatrix();
}
function clearInput(){
  keys.clear();
  drag=null;
  stick.id=null;
  stick.x=stick.y=0;
  el('i').style.transform='';
  lastFrame=0;
}
function changeRoof(closed){
  roof.visible=closed;
  renderer.shadowMap.needsUpdate=true;
  el('#roof').setAttribute('aria-pressed',String(!closed));
  el('#roof').textContent=closed?'打开廊顶':'合上廊顶';
}
function reset(){
  clearInput();
  Object.assign(player,{x:-.24,z:6,yaw:0,pitch:-.045});
  stride=0;
  changeRoof(true);
}
function free(x,z){
  return !pillars.some(center=>Math.abs(z-center)<.51 && (Math.abs(x-1.55)<.51 || x < -1.02));
}
function step(dt){
  const held=code=>Number(keys.has(code));
  player.yaw+=(held('ArrowLeft')-held('ArrowRight'))*dt*1.8;
  player.pitch=clamp(player.pitch+(held('KeyQ')-held('KeyE'))*dt*1.4,-1.35,1.53);
  const right=held('KeyD')-held('KeyA')+stick.x;
  const forward=Math.max(held('KeyW'),held('ArrowUp'))-Math.max(held('KeyS'),held('ArrowDown'))-stick.y;
  const speed=2.35*dt/Math.max(1,Math.hypot(right,forward));
  const c=Math.cos(player.yaw),s=Math.sin(player.yaw);
  const x=clamp(player.x+speed*(right*c-forward*s),-1.48,4.95);
  const z=clamp(player.z-speed*(forward*c+right*s),-10.85,10.85);
  const startX=player.x,startZ=player.z;
  if(free(x,player.z))player.x=x;
  if(free(player.x,z))player.z=z;
  const moved=Math.hypot(player.x-startX,player.z-startZ);
  stride+=moved*5;
  const bob=reduced.matches?0:Math.sin(stride)*.019;
  camera.position.set(player.x,1.59+bob,player.z);
  camera.rotation.set(player.pitch,player.yaw,0,'YXZ');
}
function feedback(){
  const {x,z,pitch}=player;
  const wet=wetAt(x,z),inBay=Math.abs(z)<opening;
  const place=x>edge?'街面':inBay?'试雨段':'廊下';
  const label=place+'　·　'+(wet?'正在淋雨':'没有淋雨');
    const toward=Math.sign(z)*Math.cos(player.yaw);
  const side=Math.sign(z)*Math.sin(player.yaw);
  const direction=toward>.72?'前':toward<-.72?'后':side>0?'右':'左';
  const distance=Math.abs(z).toFixed(1);
  const hint=x>edge?'穿过相邻两根石柱，回到廊下':
    inBay?(roof.visible?'停在这里，打开廊顶再抬头看':'柱子还在，雨为什么落到了身上？'):
    Math.abs(z)>10.7?'街段尽头，转身往回走':
    '试雨段在'+direction+'方　'+distance+' 米';
  const looking=pitch>.65;
  const state=label+hint+looking;
  if(state===previous)return;
  previous=state;
  el('#readout').textContent=label;
  el('strong').textContent=hint;
  el('#look').textContent=looking?'平视':'抬头看';
  canvas.dataset.zone=x>edge?'street':inBay?'test':'arcade';
  canvas.dataset.wet=String(wet);
}
function render(t){
  const dt=lastFrame?Math.min(.05,(t-lastFrame)/1000):0;
  lastFrame=t;
  step(dt);
  feedback();
  if(!reduced.matches)fall(dt);
  else geometry.setDrawRange(roof.visible?250:0,roof.visible?drops*2-250:drops*2);
  renderer.render(scene,camera);
  requestAnimationFrame(render);
}
const codes=['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||!codes.includes(e.code))return;
  keys.add(e.code);
  e.preventDefault();
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',clearInput);
canvas.onpointerdown=e=>{
  if(drag || e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};
};
canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const scale=3/Math.max(480,canvas.clientWidth);
  player.yaw-=(e.clientX-drag.x)*scale;
  player.pitch=clamp(player.pitch-(e.clientY-drag.y)*scale,-1.35,1.53);
  drag.x=e.clientX;drag.y=e.clientY;
};
canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
function steer(e){
  if(stick.id!==e.pointerId)return;
  const b=pad.getBoundingClientRect();
  const x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
  const radius=b.width*.32;
  const length=Math.max(radius,Math.hypot(x,y));
  stick.x=x/length;stick.y=y/length;
  el('i').style.transform='translate('+stick.x*radius+'px,'+stick.y*radius+'px)';
}
pad.onpointerdown=e=>{
  if(stick.id!==null)return;
  pad.setPointerCapture(e.pointerId);
  stick.id=e.pointerId;
  steer(e);
};
pad.onpointermove=steer;
pad.onlostpointercapture=e=>{
  if(e.pointerId!==stick.id)return;
  stick.id=null;stick.x=stick.y=0;
  el('i').style.transform='';
};
el('#roof').onclick=()=>changeRoof(!roof.visible);
el('#reset').onclick=reset;
el('#look').onclick=()=>{player.pitch=player.pitch>.65?0:1.42};
window.addEventListener('resize',resize);
seedRain();fall(0);reset();resize();
requestAnimationFrame(render);

