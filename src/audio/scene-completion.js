import { scene, understandingFeedback, state, save, saveSceneCompletion, isDone } from '../store.js';

import { syncSceneNext } from '../pages/scene.js';
import { syncHud } from '../pages/hud.js';

function routeSceneCompletion(id){
  var steps=state.sceneSteps[id]||{};
  if(!steps.interaction||isDone(id))return true;
  var mode=steps.audio?'normal':'simplified';
  if(!saveSceneCompletion(id,mode)){
    var retry=document.querySelector('[data-step-state="interaction"]');
    if(retry)retry.textContent='选项已保存，本站完成记录未保存。请重新提交理解动作重试。';
    return false;
  }
  var tag=document.querySelector('[data-scene-status="'+id+'"]');
  if(tag)tag.textContent=tag.textContent.replace('未完成','已完成');
  var message=document.querySelector('[data-scene-completion]');
  if(message)message.textContent='已完成：已提交本场景理解动作。';
  /* 本场景完成后立即解锁当前页任务卡，不再等待整条路线全部场景完成 */
  var submit=document.querySelector('#task-submit');
  if(submit&&submit.disabled){
    submit.disabled=false;
    var hint=submit.parentElement&&submit.parentElement.querySelector('.muted');
    if(hint)hint.remove();
  }
  syncSceneNext(id);
  syncHud('scene',id);
  return true;
}
function step(id,key,value,extra){
  state.sceneSteps[id]=state.sceneSteps[id]||{};
  state.sceneSteps[id][key]=value;
  if(extra)Object.assign(state.sceneSteps[id],extra);
  if(!save()){
    var storageNotice=document.querySelector('[data-scene-completion]');
    if(storageNotice)storageNotice.textContent='本机存储不可用：步骤已暂存在当前页面，请检查浏览器存储权限后重试。';
    return false;
  }
  return routeSceneCompletion(id);
}

document.addEventListener('click',function(event){
  var read=event.target.closest('[data-scene-read]');
  if(read){var id=read.dataset.sceneRead;if(!step(id,'read',true))return;read.disabled=true;read.textContent='图文已确认阅读';var status=document.querySelector('[data-step-state="read"]');if(status)status.textContent='已完成';return}
  var choice=event.target.closest('[data-understanding]');
  if(choice){choice.parentElement.querySelectorAll('[data-understanding]').forEach(function(x){x.classList.remove('selected');x.setAttribute('aria-checked','false');x.tabIndex=x===choice?0:-1});choice.classList.add('selected');choice.setAttribute('aria-checked','true');return}
  var submit=event.target.closest('[data-understanding-submit]');
  if(submit){
    var picked=document.querySelector('#scene-interaction .option.selected'),status1=document.querySelector('[data-step-state="interaction"]');
    if(!picked){if(status1){status1.setAttribute('aria-live','polite');status1.textContent='请先选择一项';}return}
    var sceneId=submit.dataset.understandingSubmit;
    var prevAttempts=(state.sceneSteps[sceneId]&&state.sceneSteps[sceneId].understandingAttempts)||0;
    if(!step(sceneId,'interaction',true,{read:true,understandingChoice:Number(picked.dataset.understanding),understandingAttempts:prevAttempts+1}))return;
    submit.textContent='重新提交理解动作';
    if(status1){status1.setAttribute('aria-live','polite');status1.textContent=understandingFeedback(scene(sceneId),state.sceneSteps[sceneId]);}
    return;
  }
  var fallback=event.target.closest('[data-scene-fallback]');
  if(fallback){var fallbackId=fallback.dataset.sceneFallback;if(!state.sceneSteps[fallbackId]||!state.sceneSteps[fallbackId].read){var completion=document.querySelector('[data-scene-completion]');if(completion)completion.textContent='请先确认已阅读图文卡，再使用文字稿替代。';return}if(!step(fallbackId,'fallback',true))return;fallback.disabled=true;fallback.textContent='已使用文字稿替代';var audioState=document.querySelector('[data-step-state="audio"]');if(audioState)audioState.textContent='声音：已使用文字稿替代';return}
});

/* 选项组键盘操作：方向键/Home/End 移动并选中，符合 radiogroup 的预期；
   选中后派发 click，复用理解动作与路线任务已有的选择处理。 */
document.addEventListener('keydown',function(event){
  var option=event.target.closest('.journal-options [role="radio"]');
  if(!option)return;
  var group=option.closest('[role="radiogroup"]');
  if(!group)return;
  var options=Array.prototype.slice.call(group.querySelectorAll('[role="radio"]'));
  var index=options.indexOf(option),next=-1;
  if(event.key==='ArrowRight'||event.key==='ArrowDown')next=(index+1)%options.length;
  else if(event.key==='ArrowLeft'||event.key==='ArrowUp')next=(index-1+options.length)%options.length;
  else if(event.key==='Home')next=0;
  else if(event.key==='End')next=options.length-1;
  else return;
  event.preventDefault();
  options.forEach(function(x,i){x.tabIndex=i===next?0:-1});
  options[next].focus();
  options[next].click();
});

document.addEventListener('ended',function(event){
  var audio=event.target;
  if(!audio.matches('audio[data-audio-kind="required"]'))return;
  var player=audio.closest('[data-audio-player]');
  var card=audio.closest('.scene-learning-card');
  var readButton=card&&card.querySelector('[data-scene-read]');
  var id=readButton&&readButton.dataset.sceneRead;
  if(!id)return;
  if(!step(id,'audio',true))return;
  var status=document.querySelector('[data-step-state="audio"]');
  if(status)status.textContent='声音：已播放完整';
  var fallback=document.querySelector('[data-scene-fallback]');
  if(fallback){fallback.disabled=true;fallback.textContent='声音已完成'}
  if(player)player.setAttribute('data-audio-complete','true');
},true);
