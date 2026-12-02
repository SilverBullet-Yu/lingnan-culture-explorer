import './guangzhou-architecture.css';
import { showRegionObservation } from './regions.js';

import { guangzhouRegionHash } from '../route-links.js';
const buildingId = 'chen-clan-entrance-hall';
const arcadeBuildingId = 'arcade-typical';
const buildingHash = '#building/' + buildingId;
const arcadeBuildingHash = '#building/' + arcadeBuildingId;
const asset = 'architecture/' + buildingId + '/';
const arcadeAsset = 'architecture/' + arcadeBuildingId + '/';

export function guangzhouArchitecture(){
  return '<section class="gz-architecture" aria-labelledby="gz-architecture-title"><p class="gz-kicker">广州地区观察</p>'
    + '<h2 id="gz-architecture-title">建筑与街巷</h2><p>从两种不同的建筑空间，找出街道和门厅里的线索。两个案例可独立观察。</p>'
    + '<ul class="gz-cases"><li><span class="gz-kicker">01 · 读图观察</span><h3>骑楼柱廊</h3><p>雨天不进店，行人可以在哪里走？</p>'
    + '<button class="gz-action" type="button" aria-haspopup="dialog" data-gz-arcade>观察骑楼柱廊</button></li>'
    + '<li><span class="gz-kicker">02 · 三维观察</span><h3>陈家祠正门厅</h3><p>换个角度看屋面、山墙与前檐石柱。</p>'
    + '<a class="gz-action" href="'+buildingHash+'" data-gz-building>观察陈家祠正门厅 · 3D</a></li>'
    + '<li><span class="gz-kicker">03 · 三维观察</span><h3>恩宁路典型骑楼</h3><p>观察上盖、连续廊道与店面入口的关系。</p>'
    + '<a class="gz-action" href="'+arcadeBuildingHash+'" data-gz-arcade-building>观察恩宁路典型骑楼 · 3D</a></li></ul></section>';
}

export function bindGuangzhouArchitecture(root){
  const button=root.querySelector('[data-gz-arcade]');
  if(button)button.onclick=()=>showRegionObservation('region-gz',button,root);
}

export function buildingPage(id){
  if(id!==buildingId&&id!==arcadeBuildingId)return '<section class="empty"><h1>没有找到这个建筑</h1><p>请从地区索引重新选择观察案例。</p><a class="btn" href="#regions">← 返回地区索引</a></section>';
  const arcade=id===arcadeBuildingId;
  const title=arcade?'恩宁路典型骑楼':'陈家祠正门厅';
  const caseNo=arcade?'案例 03':'案例 02';
  const evidence=arcade?'程序化教学示意，参考广州西关骑楼公开资料，非具体单体测绘复原。':'首进正门厅教学示意，非测绘复原。拆解不代表实际营造顺序。';
  const question=arcade?'观察上盖、连续廊道与店面入口：哪一段可以遮雨？廊道如何把街道和店面连起来？':'对照正面和侧面，再看拆解状态：你能指出前檐石柱、屋面和山墙各在哪里吗？';
  const clues=arcade?'上盖向街道悬挑，柱列形成廊下步行空间；底层向街开敞，楼身承载窗格与立面构件。':'前檐石柱沿正面排开；屋面与山墙不是同一个构件：屋面在上方，沿屋面两端往下找，可见侧面的山墙。';
  const fig=arcade?'<figure><svg role="img" aria-label="骑楼空间示意" viewBox="0 0 360 160"><rect x="20" y="120" width="320" height="12" fill="#b2a898"/><rect x="45" y="55" width="22" height="65" fill="#b2a898"/><rect x="145" y="55" width="22" height="65" fill="#b2a898"/><rect x="245" y="55" width="22" height="65" fill="#b2a898"/><rect x="30" y="45" width="280" height="12" fill="#d9c3a0"/><rect x="55" y="20" width="220" height="25" fill="#8d6651"/><text x="20" y="150" fill="currentColor">廊道 · 店面入口 · 上盖</text></svg><figcaption>图文回退 · 程序化教学示意。</figcaption></figure>':'<figure><img decoding="async" data-src="'+asset+'assembled.png" alt="正门厅完整态"><figcaption>完整态 · 从入口两侧找沿前檐排列的石柱。</figcaption></figure><figure><img decoding="async" data-src="'+asset+'exploded.png" alt="正门厅拆解态"><figcaption>拆解态 · 屋面与下方体块拉开，可对照两端山墙的位置。</figcaption></figure>';
  return '<section class="gz-building" aria-labelledby="gz-building-title">'
    + '<div class="gz-building-bar"><a class="gz-action" href="'+guangzhouRegionHash+'">← 返回广州地区详情</a><span class="gz-kicker">广州 / 建筑与街巷 / '+caseNo+'</span></div>'
    + '<div class="gz-building-brief"><div><h1 id="gz-building-title" tabindex="-1">'+title+'</h1><p class="gz-evidence">'+evidence+'</p></div>'
    + '<div class="gz-question"><p><strong>观察任务</strong>｜'+question+'</p>'
    + '<details><summary>查看观察线索</summary><p>'+clues+'</p></details></div></div>'
    + '<div class="gz-building-tools"><button class="gz-action" type="button" data-gz-mode hidden>切换为图文观察</button><p data-gz-status role="status"></p></div>'
    + '<div data-gz-stage></div><div class="gz-building-figures" data-gz-figures hidden>'+fig+'</div></section>';
}

/* 独立页是同源静态交付物；以原有加载指示和拆解控件判断就绪，不只看 iframe load。 */
export function bindBuildingPage(root){
  const stage=root.querySelector('[data-gz-stage]');
  if(!stage)return ()=>{};
  root.dataset.building=root.querySelector('h1')?.textContent==='恩宁路典型骑楼'?'arcade-typical':'chen-clan-entrance-hall';
  const figures=root.querySelector('[data-gz-figures]'), toggle=root.querySelector('[data-gz-mode]');
  const status=root.querySelector('[data-gz-status]'), compact=matchMedia('(max-width: 900px)');
  const systemMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let frame, observer, timer;
  function clearWatch(){observer?.disconnect();observer=undefined;clearTimeout(timer);}
  function removeFrame(){clearWatch();frame?.remove();frame=undefined;}
  function showFigures(message,allow3D){
    const hadFrameFocus=frame&&document.activeElement===frame;
    removeFrame();
    figures.hidden=false;
    figures.querySelectorAll('img[data-src]').forEach(img=>{img.src=img.dataset.src;delete img.dataset.src;});
    toggle.hidden=!allow3D;toggle.textContent='打开 3D 观察';status.textContent=message;
    if(hadFrameFocus)(allow3D?toggle:root.querySelector('h1')).focus({preventScroll:true});
  }
  function failed(){showFigures('3D 无法使用，已切换到图文观察。',false);}
  function showViewer(){
    removeFrame();figures.hidden=true;toggle.hidden=false;toggle.textContent='切换为图文观察';status.textContent='正在加载 3D 建筑…';
    frame=document.createElement('iframe');
    const current=frame;
    current.title=(root.dataset.building==='arcade-typical'?'恩宁路典型骑楼三维模型':'陈家祠正门厅三维模型');
    current.addEventListener('error',failed);
    current.addEventListener('load',()=>{
      if(frame!==current)return;
      try{
        const doc=current.contentDocument, loading=doc?.getElementById('loading'), slider=doc?.getElementById('slider');
        function sync(){
          if(frame!==current)return;
          if(!loading||!slider||loading.textContent.includes('无法加载')){failed();return;}
          if(!loading.hidden||slider.disabled)return;
          clearWatch();status.textContent='';
          if(document.body.classList.contains('reduced-motion')||systemMotion.matches){
            for(const id of ['auto','dust']){const control=doc.getElementById(id);if(control){control.disabled=true;control.title='已启用减少动效';}}
          }
          doc.querySelector('canvas')?.addEventListener('webglcontextlost',failed,{once:true});
        }
        if(loading&&slider){observer?.disconnect();observer=new MutationObserver(sync);observer.observe(loading,{attributes:true,childList:true,subtree:true,characterData:true});observer.observe(slider,{attributes:true,attributeFilter:['disabled']});}
        sync();
      }catch{failed();}
    });
    current.src=(root.dataset.building==='arcade-typical'?arcadeAsset:asset)+'index.html';
    timer=setTimeout(failed,15000);
    stage.append(current);
  }
  const narrow=()=>showFigures(root.dataset.building===arcadeBuildingId?'窄屏使用图文观察；请参照下方示意图。':'窄屏使用图文观察；对照两张图也能完成同一个问题。',false);
  const adapt=()=>{if(compact.matches)narrow();else if(!frame)showFigures('',true);};
  toggle.onclick=()=>frame?showFigures('',true):showViewer();
  compact.addEventListener('change',adapt);
  if(compact.matches)narrow();else showViewer();
  return ()=>{compact.removeEventListener('change',adapt);removeFrame();};
}
