import { state, isDone, routes } from '../store.js';
import { me } from './me.js';

export function fieldMe(){
  const hasRecords=state.favorites.length||Object.values(state.notes).some(n=>n&&typeof n==='object')
    ||state.data.tasks.some(t=>state.results[t.id]&&typeof state.results[t.id]==='object')
    ||routes().some(r=>Object.hasOwn(state.routeDone,r.id)||r.scene_ids.some(id=>{
      const steps=state.sceneSteps[id]||{};
      return isDone(id)||steps.read||steps.interaction||steps.audio||steps.fallback;
    }));
  const heading='<p class="regions-kicker">田野手记 / 04</p><h1 id="regions-heading">我的探索</h1><p class="regions-intro">回看观察、收藏和沿途写下的笔记。</p>';
  const blank='<div class="field-blank"><span>个人手记　/　扉页</span><h3>今天，从哪里开始？</h3><p>你的第一条手记，从一次观察开始。</p><a class="regions-entry" href="./learning/index.html">进入学习主线　→</a></div>';
  const left='<div class="regions-left">'+heading+(hasRecords?'':blank)+'</div>';
  const index='<div class="field-journey"><div><i>01</i><span><b>观察笔记</b><small>还没有写下笔记</small></span></div><div><i>02</i><span><b>收藏的场景</b><small>还没有收藏场景</small></span></div></div>';
  // 录音在 IndexedDB 中异步加载；没有同步记录也要提供可打开的管理入口。
  const management='<div class="field-records">'+me('h5')+'</div>';
  return left+'<article class="regions-folio"><div class="regions-note-head"><b>手记索引</b><span>本机记录</span></div><h2>我的记录</h2>'
    +(hasRecords?'<div class="field-journey"><div><i>01</i><span><b>观察笔记</b><small>'+Object.values(state.notes).filter(n=>n&&typeof n==='object').length+' 篇笔记</small></span></div><div><i>02</i><span><b>收藏内容</b><small>在下方查看与管理</small></span></div></div>':index)+'<p class="regions-hint"><b>保存位置</b>记录仅保存在当前浏览器。</p>'
    +'<div class="regions-note-foot"><span>岭南游纪 / 田野手记</span><a class="regions-entry" href="#home">返回文化地图　→</a></div>'
    +(hasRecords?'':'<details class="field-record-management"><summary>查看录音与本机数据管理</summary>'+management+'</details>')+'</article>'+(hasRecords?management:'');
}
