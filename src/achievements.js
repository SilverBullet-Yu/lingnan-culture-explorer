/* 只读汇总，不从总分、足迹或本轮练习反推历史完成时间。 */
import {state,isDone,routeCompletedAt,storeReadFailed,routeById,scene,recordedTask,taskFor,taskSubmitted} from './store.js';
import {architectureRouteId,architectureStops,observationId,yinggeRouteId} from './route-links.js';

export function achievements(quiz, workshop) {
  const ids=routeById(yinggeRouteId).scene_ids;
  const observed=architectureStops.some(s=>isDone(observationId(s.id)));
  const answered=ids.some(id=>isDone(id)||state.sceneSteps[id]?.interaction||taskSubmitted(state.results[taskFor(id).id]));
  const routeError=storeReadFailed('progress','routeDone');
  const stamps=[
    ['建筑',routeError||storeReadFailed('observations','notes'),routeCompletedAt(architectureRouteId),observed||state.notes[architectureRouteId]?.text?.trim?.()],
    ['英歌',routeError||storeReadFailed('sceneSteps','results'),routeCompletedAt(yinggeRouteId),answered],
    ['织染',workshop.readError,workshop.completed,workshop.participated],
    ['食桌',quiz.readError,quiz.completed,quiz.participated],
  ].map(([name,error,done,started])=>({name,status:error?'读取失败':done?'已达成':started?'探索中':'未探索'}));
  return {stamps,count:stamps.filter(s=>s.status==='已达成').length,error:stamps.some(s=>s.status==='读取失败')};
}

// 逐题只统计最近一次。老版任务能按当时题面回看，也不与新题比较。
export function recentAnswers(){
  const ids=routeById(yinggeRouteId).scene_ids;
  return ids.map(id=>{
    const s=scene(id),step=state.sceneSteps[id]||{},task=taskFor(id),result=state.results[task.id];
    const status=(submitted,choice,options,answer)=>!submitted?'未交'
      :!Number.isInteger(choice)||options?.[choice]===undefined?'不可比':choice===answer?'答对':'待回顾';
    const understanding=status(isDone(id)||step.interaction,step.interaction?step.understandingChoice:null,s.understanding_options,s.understanding_answer);
    const current=recordedTask(task,result)===task;
    const application=status(taskSubmitted(result),result?.answer,current?task.options:null,task.answer);
    return {id,title:s.title.split('：')[0],understanding,application};
  });
}
