// 以浏览器实际状态驱动按钮。拒绝全屏时仍留在当前观察位置。
export function syncFullscreen(){
  for (const button of document.querySelectorAll('[data-fullscreen]')) {
    button.hidden=!document.fullscreenEnabled;
    const active=!!document.fullscreenElement;
    button.title=active?'退出全屏':'进入全屏';
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-pressed',String(active));
  }
}

document.addEventListener('fullscreenchange',syncFullscreen);
document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-fullscreen]');
  if(!button||!document.fullscreenEnabled)return;
  try {
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    await journeyNotice('浏览器未能切换全屏。你可以继续在当前窗口探索。','窗口显示');
  }
});

// 路由变更时终止旧页面确认，避免将旧选择提交到另一条记录。
function promptSheet(message,title,action){
  const dialog=document.createElement('dialog');
  dialog.className='journey-confirm';
  dialog.setAttribute('aria-labelledby','journey-prompt-title');
  dialog.setAttribute('aria-describedby','journey-prompt-message');
  dialog.toggleAttribute('data-risk',!!action);
  dialog.innerHTML='<form method="dialog"><h2 id="journey-prompt-title"></h2><p id="journey-prompt-message"></p><div class="choices"><button value="cancel" autofocus>取消</button><button value="accept"></button></div></form>';
  dialog.querySelector('h2').textContent=title;
  dialog.querySelector('p').textContent=message;
  dialog.querySelector('[value=accept]').textContent=action||'知道了';
  dialog.querySelector('[value=cancel]').hidden=!action;
  const trigger=document.activeElement;
  const cancel=()=>dialog.close('cancel');
  return new Promise(resolve=>{
    dialog.addEventListener('close',()=>{
      window.removeEventListener('hashchange',cancel);
      dialog.remove();
      if(trigger?.isConnected)trigger.focus({preventScroll:true});
      resolve(dialog.returnValue==='accept');
    },{once:true});
    window.addEventListener('hashchange',cancel,{once:true});
    document.body.append(dialog);
    dialog.showModal();
  });
}

export const journeyNotice=(message,title='保存提示')=>promptSheet(message,title);
export const journeyConfirm=(message,action)=>promptSheet(message,'核对这次操作',action);
