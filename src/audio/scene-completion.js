/* 选项组键盘操作：方向键/Home/End 移动并选中，符合 radiogroup 的预期；
   选中后派发 click，复用路线任务与建筑判断的选择处理。 */
document.addEventListener('keydown',function(event){
  var option=event.target.closest('#task-card [role="radio"], #gz-quiz [role="radio"]');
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
