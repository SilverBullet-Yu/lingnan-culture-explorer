/* 场景页：叙事、环境声/旁白、方言卡、跟读对比、文化任务与场景答疑。
   播放与录音事件统一由 audio/recorder.js 在 document 级委托处理，本页不绑事件。 */
import { understandingFeedback, state, phraseLang, TASK_TYPES, isDone, scene, region, phraseFor, taskFor, fav, fmtDate, esc, safeUrl, routeForScene } from '../store.js';
import { routeLearningHash } from '../route-links.js';
import { assetBadge } from '../asset-badges.js';
import { missingPage } from './missing.js';
import { playerMarkup } from '../audio/player.js';
import '../styles/journal-scenes.css';

function phraseAssessBlock(p){
  var cur=state.phraseAssess&&state.phraseAssess[p.id]?state.phraseAssess[p.id].level:'';
  var levels=['已听懂','已跟读','需再练'];
  return '<div class="phrase-assess" role="group" aria-label="方言跟读自评" style="margin-top:10px">'
    +'<span class="muted" style="margin-right:8px">学习自评：</span>'
    +levels.map(function(lv){
      var on=cur===lv;
      return '<button type="button" class="fav-chip'+(on?' on':'')+'" data-phrase-assess="'+lv+'" data-phrase-id="'+esc(p.id)+'" aria-pressed="'+on+'">'+lv+'</button>';
    }).join(' ')
    +'<span class="muted" role="status" aria-live="polite" data-phrase-assess-status="'+esc(p.id)+'" style="margin-left:8px">'+(cur?'已记录自评：'+esc(cur):'可随时标记练习感受')+'</span>'
    +'</div>';
}

function sceneNextAction(id){
  const rt=routeForScene(id), task=taskFor(id);
  const ids=rt.scene_ids;
  const ordered=ids.slice(ids.indexOf(id)+1).concat(ids.slice(0,ids.indexOf(id)));
  if(!isDone(id))return { label:'先提交本站理解题' };
  if(task&&!state.results[task.id])return { href:'#scene/'+id+'/task', label:'去完成本站任务 →' };
  if(state.routeDone[rt.id])return { href:'#me', label:'查看路线成果 →' };
  const nextId=ordered.find(key=>!isDone(key)||!state.results[taskFor(key)?.id]);
  const next=scene(nextId);
  if(next&&isDone(nextId))return { href:'#scene/'+nextId+'/task', label:'补交任务：'+shortTitle(next.title)+' →' };
  if(next)return { href:'#scene/'+nextId, label:'下一站：'+shortTitle(next.title)+' →' };
  return { href:routeLearningHash(rt.id), label:'查看行程进度 →' };
}

function sceneNext(id, className){
  const action=sceneNextAction(id);
  return '<a data-scene-next class="'+className+'"'+(action.href?' href="'+esc(action.href)+'"':'')+'>'+esc(action.label)+'</a>';
}

export function syncSceneNext(id){
  const target=document.querySelector('[data-scene-next]');
  if(!target)return;
  const action=sceneNextAction(id);
  target.textContent=action.label;
  if(action.href)target.setAttribute('href',action.href);
  else target.removeAttribute('href');
}

export function taskResultHtml(t,res){
  if(!res)return '';
  var ok=res.answer===t.answer;
  var attempts=res.attempts||1;
  if(ok)return '<b>回答正确</b><span class="muted">'+fmtDate(res.at)+' · 已记录本次提交</span><br>你的选择：'+esc(t.options[res.answer])+(t.explanation?'<br>'+esc(t.explanation):'');
  if(attempts<2)return '<b>再想想（第 1 次尝试）</b><span class="muted">'+fmtDate(res.at)+' · 已记录本次提交</span><br>你的选择：'+esc(t.options[res.answer])+'<br>提示：请回看本页图文、方言释义或现场线索再试一次；再次答错将显示完整解析。';
  return '<b>回答错误，再想想</b><span class="muted">'+fmtDate(res.at)+' · 已记录本次提交</span><br>你的选择：'+esc(t.options[res.answer])+'<br>正确答案：'+esc(t.options[t.answer])+'<br>'+esc(t.explanation);
}

function readingsBlock(p){
  if(!p.readings||!p.readings.length)return '';
  return '<div class="readings"><div class="head"><h3>多地区读音对照</h3><span class="tag">来源可查 · 读音待母语者复核</span></div><div class="reading-grid">'+p.readings.map(function(r){
    return '<div class="reading-item"><b>'+esc(r.region)+'</b><span class="reading-text">'+esc(r.text)+'</span><small>'+esc(r.reading)+'</small><p>'+esc(r.note||'')+'</p>'+(r.source_url?'<small class="muted"><a href="'+esc(safeUrl(r.source_url))+'" target="_blank" rel="noopener noreferrer">'+esc(r.source||'来源')+' ↗</a></small>':'')+'</div>';
  }).join('')+'</div></div>';
}

function qaBlock(id){
  var list=(state.data.qa||[]).filter(function(q){return q.scene_id===id});
  if(!list.length)return '';
  var suggests=list.slice(0,3).map(function(q){return '<button type="button" class="qa-suggest-btn" data-qa-suggest="'+esc(q.question)+'">'+esc(q.question)+'</button>'}).join('');
  return '<div class="card qa-card" id="qa-card"><span class="tag">场景答疑</span><h2>有疑问？问问这个场景</h2><p class="muted">回答只来自本场景的审核知识库，不接入生成式 AI，也不会调用外部服务。</p><form id="qa-form"><label class="sr-only" for="qa-input">输入你的问题</label><div class="qa-row"><input id="qa-input" type="text" autocomplete="off" placeholder="例如：为什么茶楼要搭台？" maxlength="120"><button class="btn" type="submit">提问</button></div></form><div class="qa-suggest" role="group" aria-label="可以这样问">'+suggests+'</div><div id="qa-result" class="qa-result" role="status" aria-live="polite"></div><p class="muted" style="margin:10px 0 0">本场景知识库共 '+list.length+' 条审核问答。超出范围的问题会统一答复「当前内容暂未覆盖」。</p></div>';
}

function mobileScenePage(id){
  var s=scene(id);if(!s)return missingPage('场景');
  var rg=region(s.region_id);if(!rg)return missingPage('场景');
  var p=phraseFor(s.phrase_id);if(!p)return missingPage('场景');
  var rt=routeForScene(id);if(!rt)return missingPage('场景');
  var t=taskFor(id);
  var d=isDone(id);var steps=state.sceneSteps[id]||{};var note=state.notes[id];var en=phraseLang==='en';
  var chosen=Number.isInteger(steps.understandingChoice)?steps.understandingChoice:-1;
  var idx=(rt.scene_ids||[]).indexOf(id);
  var prevS=idx>0?scene(rt.scene_ids[idx-1]):null;

  var review=s.narrative.review_status==='reviewed'?'已审核（课程原型）':'待复核';
  var storyCard='<div class="card scene-learning-card"><h2>先看懂这个场景</h2><p>'+esc(s.narrative.story)+'</p><div class="facts" style="grid-template-columns:1fr"><div class="fact"><b>地点</b>'+esc(s.narrative.place)+'</div><div class="fact"><b>人物</b>'+esc(s.narrative.people)+'</div><div class="fact"><b>物件</b>'+esc(s.narrative.objects)+'</div></div><p class="content-status"><small class="muted" style="overflow-wrap:anywhere">内容状态：'+review+(s.narrative.source_note?' · '+esc(s.narrative.source_note):'')+'</small></p>'+playerMarkup(s.narrative.ambient_url,s.narrative.ambient_label||'环境声',s.narrative.ambient_note,true)+(s.narrative.audio_url?playerMarkup(s.narrative.audio_url,s.narrative.audio_label||'旁白音频',s.narrative.audio_note,false,'required'):'<p class="muted" style="margin-top:10px"><b>旁白待补：</b>'+esc(s.narrative.audio_note||'本场景旁白尚未提供，可先阅读文字稿。')+'</p>')+'<p class="muted" style="margin-top:10px">'+(s.narrative.audio_url?'可听旁白辅助阅读；提交理解题并查看反馈，再做本站文化任务。':'先看图文找线索，提交理解题并查看反馈，再做本站文化任务。')+'</p></div>';

  var langCard='<div class="language"><div class="phrase-head"><strong>'+esc(p.text)+'</strong><span class="phrase-tools"><button class="fav-chip'+(fav(p.id)?' on':'')+'" data-fav="'+esc(p.id)+'" data-fav-off="☆ 收藏这句表达" data-fav-on="★ 已收藏这句表达" aria-pressed="'+fav(p.id)+'">'+(fav(p.id)?'★ 已收藏这句表达':'☆ 收藏这句表达')+'</button><button id="phrase-lang" aria-pressed="'+en+'">'+(en?'中文释义':'英文释义')+'</button></span></div><p class="reading"><b>读音：</b>'+esc(p.reading)+'</p><p class="reading-note">'+esc(p.reading_note)+'</p><p class="phrase-meaning">'+(en?'<b>Meaning (EN)：</b>'+esc(p.meaning_en):'<b>普通话释义：</b>'+esc(p.meaning_zh))+'</p><div class="facts" style="grid-template-columns:1fr 1fr"><div class="fact"><b>说话人</b>'+esc(p.speaker)+'</div><div class="fact"><b>使用对象</b>'+esc(p.audience)+'</div><div class="fact"><b>使用场合</b>'+esc(p.occasion)+'</div><div class="fact"><b>来源地区</b>'+esc(p.source_region)+'</div></div><p style="margin:10px 0 0"><small class="muted">状态：'+(p.review_status==='pending_review'?'待母语者复核':'已由母语者复核')+' · 音频'+(p.audio_url?'已提供（'+esc(p.audio_label||(p.audio_source==='synthetic'?'合成语音 · 非真人录音':p.audio_source==='spliced'?'真人单字发音拼接':'真人录音'))+'）':'待提供')+'</small></p>'+playerMarkup(p.audio_url,(p.audio_url?(p.audio_label||'合成语音 · 非真人录音')+' · ':'示范音频 · ')+p.text,p.audio_url?((p.audio_note?p.audio_note+' ':'')+'可切换 0.75× 慢速或重听，再录下自己的跟读做对比。'):(p.audio_note||'示范音频待提供，可先阅读读音与释义。'),false,'phrase')+readingsBlock(p)+'<div class="rec-practice" data-rec data-scene="'+esc(id)+'" data-phrase="'+esc(p.id)+'" role="group" aria-label="跟读练习"><div class="rec-head"><b>跟读练习</b><span class="rec-chip">仅保存在本机</span></div><p class="muted rec-hint">'+(p.audio_url?'先播放上方示范音频（可慢速），再录下自己的跟读；录音结束后可用「原声 → 我的跟读」连续对比。':'示范音频待提供，可先自己录一句跟读，回放练习。')+'</p><div class="rec-row"><button class="rec-btn" data-rec-act="toggle">● 开始录音</button><span class="rec-status" id="rec-status" role="status">未开始</span></div><div class="rec-result" id="rec-result" hidden><audio class="rec-playback" controls></audio><div class="rec-row" style="margin-top:8px"><button class="rec-mini" data-rec-act="rerecord">重录</button><button class="rec-mini" data-rec-act="save">保存到本机</button>'+(p.audio_url?'<button class="rec-mini" data-rec-act="compare">原声 → 我的跟读</button>':'')+'</div></div><p class="muted rec-legal">录音仅保存在本机浏览器（IndexedDB），不会上传，也不做任何评分。</p>'+phraseAssessBlock(p)+'</div></div>';

  var interaction='<div class="card scene-interaction" id="scene-interaction"><span class="tag">场景理解动作</span><h2>'+esc(s.understanding_prompt||'看完图文，选出最符合现场线索的一项。')+'</h2>'+'<div role="radiogroup" aria-label="理解动作选项">'+(s.understanding_options||[]).map(function(o,i){return '<button type="button" class="option'+(steps.understandingChoice===i?' selected':'')+'" role="radio" aria-checked="'+(steps.understandingChoice===i)+'" tabindex="'+(i===(chosen>=0?chosen:0)?'0':'-1')+'" data-understanding="'+i+'">'+esc(o)+'</button>'}).join('')+'</div>'+'<div class="actions"><button class="btn" data-understanding-submit="'+esc(id)+'">'+(steps.interaction?'重新提交理解动作':'提交理解动作')+'</button><span role="status" data-step-state="interaction">'+esc(understandingFeedback(s,steps))+'</span></div></div>';
  var sceneReady=d;
  var taskCard='';
  if(t){var res=state.results[t.id];var ok=res&&res.answer===t.answer;
    taskCard='<div class="card" style="margin-top:16px" id="task-card"><span class="tag">文化任务 · '+TASK_TYPES[t.type]+'</span><h2 style="margin:8px 0 4px">理解检查</h2><p>'+esc(t.prompt)+'</p>'+'<div role="radiogroup" aria-label="任务答案选项">'+t.options.map(function(o,i){return '<button class="option" role="radio" aria-checked="false" tabindex="'+(i===0?'0':'-1')+'" data-a="'+i+'">'+esc(o)+'</button>'}).join('')+'</div>'+'<div class="actions" style="margin-top:12px"><button class="btn" id="task-submit" '+(!sceneReady?'disabled':'')+'>'+(res?'重新提交':'提交答案')+'</button>'+(sceneReady?'':'<span class="muted">提交本场景理解动作后开放</span>')+'</div><div id="task-result" class="result '+(res?(ok?'good':'bad'):'')+'" role="status" aria-live="polite"'+(res?'':' hidden')+'>'+taskResultHtml(t,res)+'</div></div>';
  }
  var prevLink=prevS?'<a class="btn secondary" href="#scene/'+esc(prevS.id)+'">← 上一站：'+esc(prevS.title)+'</a>':'';
  var nextLink=sceneNext(id,'btn secondary');
  var aside='<aside><div class="card"><button class="btn" style="width:100%" data-fav="'+esc(id)+'" data-fav-off="收藏场景" data-fav-on="已收藏场景">'+(fav(id)?'已收藏场景':'收藏场景')+'</button><p class="muted" data-scene-completion role="status" aria-live="polite">'+(d?'已完成：已提交本场景理解动作。':'完成条件：提交本场景理解动作即可完成')+'</p></div><div class="card" style="margin-top:16px"><h3>探索笔记</h3><p class="muted">'+(note?'最后更新：'+fmtDate(note.at):'笔记仅保存在本机浏览器。')+'</p><textarea class="note-area" id="note-text" aria-label="场景笔记" placeholder="记下一条能支持判断的细节，或还没弄清的问题…">'+esc(note?note.text:'')+'</textarea><button class="btn secondary" style="width:100%" data-note="'+esc(id)+'">'+(note?'更新笔记':'保存笔记')+'</button></div><div class="card" style="margin-top:16px"><h3>场景导航</h3><div class="scene-nav">'+prevLink+nextLink+'</div><a class="btn" href="'+esc(routeLearningHash(rt.id))+'" style="width:100%;margin-top:10px">返回路线</a></div></aside>';

  var coverImg=s.cover_image?'<img class="scene-cover-image" src="'+esc(s.cover_image)+'" alt="'+esc(s.cover_caption||s.title)+'" width="1160" height="600">':'';
  var coverSource=s.source_url?' · <a href="'+esc(safeUrl(s.source_url))+'" target="_blank" rel="noopener noreferrer">阅读背景资料 ↗</a>':'';
  var coverCaption=s.cover_caption?'<p class="scene-cover-caption">'+assetBadge(s.cover_image)+esc(s.cover_caption)+coverSource+'</p>':'';
  var cid='card:'+id;
  var coverFav='<button class="fav-chip scene-cover-fav'+(fav(cid)?' on':'')+'" data-fav="'+esc(cid)+'" data-fav-off="☆ 收藏图文卡" data-fav-on="★ 已收藏图文卡" aria-pressed="'+fav(cid)+'" aria-label="收藏图文卡：'+esc(s.title)+'">'+(fav(cid)?'★ 已收藏图文卡':'☆ 收藏图文卡')+'</button>';
  var cover='<div class="scene-cover'+(s.cover_image?' has-image':'')+'">'+coverImg+coverFav+'<div class="scene-cover-body"><span class="tag scene-status-tag" data-scene-status="'+esc(id)+'">'+esc(rg.name)+' · 场景 · '+(d?'已完成':'未完成')+'</span><h1>'+esc(s.title)+'</h1>'+coverCaption+'</div></div>';

  return '<div class="crumb"><a href="'+esc(routeLearningHash(rt.id))+'">← 返回路线：'+esc(rt.name)+'</a> / '+esc(s.title)+'</div>'+cover+'<div class="columns"><article>'+storyCard+langCard+interaction+taskCard+qaBlock(id)+'</article>'+aside+'</div>';
}

/* ---------- 桌面手记版式（对照 design-preview/desktop-route-journal.html） ----------
   只在主审于桌面传入 desktop=true 时启用。类名沿用预览原样（.scenehead/.navigator/
   .field/.fieldnotes/.quiz 等），便于 .jdesk 的样式直接生效；版式之下装的是正式产品
   那一套内容与控件：真实种子数据、真实事件委托（读图文 / 理解动作 / 声音 / 跟读 /
   释义 / 收藏 / 笔记 / 答疑 / 路线任务），不移植预览里的示例文案与示例逻辑。 */
function shortTitle(title){
  var t=String(title||'');var i=t.indexOf('：');return i>0?t.slice(0,i):t;
}
/* 复用旧控件片段 facts/fact，只换容器与列数 */
function journalFacts(rows,cols){
  if(!rows||!rows.length)return '';
  return '<div class="facts journal-facts" style="grid-template-columns:repeat('+cols+',minmax(0,1fr))">'+rows.map(function(r){
    return '<div class="fact"><b>'+esc(r[0])+'</b>'+esc(r[1])+'</div>';
  }).join('')+'</div>';
}
function desktopScenePage(id){
  var s=scene(id);if(!s)return missingPage('场景');
  var rg=region(s.region_id);if(!rg)return missingPage('场景');
  var p=phraseFor(s.phrase_id);if(!p)return missingPage('场景');
  var rt=routeForScene(id);if(!rt)return missingPage('场景');
  var t=taskFor(id);
  var steps=state.sceneSteps[id]||{};var note=state.notes[id];
  var done=isDone(id);var en=phraseLang==='en';
  var ids=(rt.scene_ids||[]).filter(function(x){return !!scene(x)});
  var idx=ids.indexOf(id);
  var routeTasks=(state.data&&state.data.tasks||[]).filter(function(x){return x.route_id===rt.id});
  var taskIndex=routeTasks.map(function(x){return x.scene_id}).indexOf(id)+1;
  var res=t?state.results[t.id]:null;
  var mode=state.progress[id]&&typeof state.progress[id]==='object'?state.progress[id].mode:'';
  var review=s.narrative.review_status==='reviewed'?'已审核（课程原型）':'待复核';
  var cid='card:'+id;

  /* 场景头：站序 + 同路线相邻场景 */
  var crumb='<div class="crumb2"><a href="'+esc(routeLearningHash(rt.id))+'">← 返回路线：'+esc(rt.name)+'</a> <i>／</i> '+esc(s.title)+'</div>';
  var nav=ids.map(function(x,i){
    var cur=x===id;
    return '<a'+(cur?' aria-current="step"':'')+' href="#scene/'+esc(x)+'">'+String(i+1).padStart(2,'0')+' '+esc(shortTitle((scene(x)||{}).title||x))+'</a>';
  }).join('');
  var scenehead='<div class="scenehead"><div class="kicker">场景手记 <i></i> 第 '+(idx+1)+' 站 / 共 '+ids.length+' 站</div>'
    +'<h1>'+esc(s.title)+'</h1>'
    +'<div class="navigator" aria-label="本站及相邻场景">'+nav+'</div></div>';

  /* 现场：图与文字稿 */
  var coverImg=s.cover_image?'<img src="'+esc(s.cover_image)+'" alt="'+esc(s.cover_caption||s.title)+'">':'';
  var coverSource=s.source_url?' · <a href="'+esc(safeUrl(s.source_url))+'" target="_blank" rel="noopener noreferrer">阅读背景资料 ↗</a>':'';
  var field='<div class="field">'
    +'<figure class="specimen">'+coverImg+'<figcaption>'+assetBadge(s.cover_image)+esc(s.cover_caption||s.title)+coverSource+'</figcaption></figure>'
    +'<div class="eyewitness">'
      +'<small>现场观察　／　'+esc(rt.name)+'</small>'
      +'<h2>先看懂这个场景</h2>'
      +'<p>'+esc(s.narrative.story)+'</p>'
      +'<div class="observe"><b>观察问题</b>'+esc(s.understanding_prompt||'看完图文，选出最符合现场线索的一项。')+'</div>'
      +'<p class="muted" style="margin-top:8px">阅读现场信息后，提交理解题并查看反馈，再做本站文化任务。声音练习可选。</p>'
      +'<details class="journal-more"><summary>更多现场信息（地点 · 人物 · 物件 · 出处 · 环境声）</summary>'
        +journalFacts([['地点',s.narrative.place],['人物',s.narrative.people],['物件',s.narrative.objects]],3)
        +'<p class="muted journal-source">内容状态：'+review+(s.narrative.source_note?' · '+esc(s.narrative.source_note):'')+'</p>'
        +'<div class="sound"><small>'+esc(s.narrative.ambient_label||'环境声')+'</small>'+playerMarkup(s.narrative.ambient_url,s.narrative.ambient_label||'环境声',s.narrative.ambient_note,true)+'</div>'
      +'</details>'
    +'</div></div>';

  /* 声音手记：读音、释义、示范录音、场景声音与文字稿 */
  var phraseLabel=(p.audio_url?(p.audio_label||(p.audio_source==='synthetic'?'合成语音 · 非真人录音':p.audio_source==='spliced'?'真人单字发音拼接':'真人录音'))+' · ':'示范音频 · ')+p.text;
  var phraseNote=p.audio_url?((p.audio_note?p.audio_note+' ':'')+'可切换 0.75× 慢速或重听，再录下自己的跟读做对比。'):(p.audio_note||'示范音频待提供，可先阅读读音与释义。');
  var rec='<div class="rec-practice" data-rec data-scene="'+esc(id)+'" data-phrase="'+esc(p.id)+'" role="group" aria-label="跟读练习">'
    +'<div class="rec-head"><b>跟读练习</b><span class="rec-chip">仅保存在本机</span></div>'
    +'<p class="muted rec-hint">'+(p.audio_url?'先播放上方示范音频（可慢速），再录下自己的跟读；录音结束后可用「原声 → 我的跟读」连续对比。':'示范音频待提供，可先自己录一句跟读，回放练习。')+'</p>'
    +'<div class="rec-row"><button class="rec-btn" data-rec-act="toggle">● 开始录音</button><span class="rec-status" id="rec-status" role="status">未开始</span></div>'
    +'<div class="rec-result" id="rec-result" hidden><audio class="rec-playback" controls></audio>'
    +'<div class="rec-row" style="margin-top:8px"><button class="rec-mini" data-rec-act="rerecord">重录</button>'
    +'<button class="rec-mini" data-rec-act="save">保存到本机</button>'
    +(p.audio_url?'<button class="rec-mini" data-rec-act="compare">原声 → 我的跟读</button>':'')+'</div></div>'
    +'<p class="muted rec-legal">录音仅保存在本机浏览器（IndexedDB），不会上传，也不做任何评分。</p>'+phraseAssessBlock(p)+'</div>';
  var sound='<article class="journal-sound">'
    +'<div class="kicker">声音手记</div>'
    +'<h2>'+esc(p.text)+'</h2>'
    +'<p class="reading"><b>读音：</b>'+esc(p.reading)+'</p>'
    +'<p class="reading-note">'+esc(p.reading_note)+'</p>'
    +'<p class="phrase-meaning">'+(en?'<b>Meaning (EN)：</b>':'<b>普通话释义：</b>')+esc(en?p.meaning_en:p.meaning_zh)+'</p>'
    +'<div class="journal-tools">'
      +'<button id="phrase-lang" aria-pressed="'+en+'">'+(en?'中文释义':'英文释义')+'</button>'
      +'<button class="fav-chip'+(fav(p.id)?' on':'')+'" data-fav="'+esc(p.id)+'" data-fav-off="☆ 收藏这句表达" data-fav-on="★ 已收藏这句表达" aria-pressed="'+fav(p.id)+'">'+(fav(p.id)?'★ 已收藏这句表达':'☆ 收藏这句表达')+'</button>'
    +'</div>'
    +'<div class="sound"><small>'+esc(p.audio_url?(p.audio_label||'示范音频'):'示范音频待提供')+'</small>'+playerMarkup(p.audio_url,phraseLabel,phraseNote,false,'phrase')+'</div>'
    +journalFacts([['说话人',p.speaker],['使用对象',p.audience],['使用场合',p.occasion],['来源地区',p.source_region]],2)
    +'<p class="muted journal-status">状态：'+(p.review_status==='pending_review'?'待母语者复核':'已由母语者复核')+' · 音频'+(p.audio_url?'已提供（'+esc(p.audio_label||'真人录音')+'）':'待提供')+'</p>'
    +readingsBlock(p)
    +rec
    +'<details class="source"><summary>场景声音与文字稿</summary>'
      +'<p>'+esc(s.narrative.story)+'</p>'
      +(s.narrative.audio_url?'<div class="sound"><small>'+esc(s.narrative.audio_label||'旁白音频')+'</small>'+playerMarkup(s.narrative.audio_url,s.narrative.audio_label||'旁白音频',s.narrative.audio_note,false,'required')+'</div>'
        :'<p class="muted">本场景暂无旁白音频，可结合上方图文与方言卡学习。</p>')
    +'</details>'
  +'</article>';

  /* 理解动作：选项、提交与反馈 */
  var chosen=Number.isInteger(steps.understandingChoice)?steps.understandingChoice:-1;
  var interaction='<article id="scene-interaction" class="journal-understanding">'
    +'<div class="kicker">理解动作</div>'
    +'<h2 class="q">'+esc(s.understanding_prompt||'看完图文，选出最符合现场线索的一项。')+'</h2>'
    +'<div role="radiogroup" aria-label="理解动作选项" class="journal-options">'
    +(s.understanding_options||[]).map(function(o,i){
      return '<button type="button" class="option'+(steps.understandingChoice===i?' selected':'')+'" role="radio" aria-checked="'+(steps.understandingChoice===i)+'" tabindex="'+(i===(chosen>=0?chosen:0)?'0':'-1')+'" data-understanding="'+i+'">'+esc(o)+'</button>';
    }).join('')
    +'</div>'
    +'<div class="actions"><button class="btn" data-understanding-submit="'+esc(id)+'">'+(steps.interaction?'重新提交理解动作':'提交理解动作')+'</button>'
    +'<span class="msg" role="status" data-step-state="interaction">'+esc(understandingFeedback(s,steps))+'</span></div>'
  +'</article>';

  /* 路线任务：未解锁时禁用提交，解锁后与移动端同一套控件 */
  var taskCard='';
  if(t){
    var ok=res&&res.answer===t.answer;
    taskCard='<section class="quiz" id="task-card">'
      +'<div class="kicker">路线任务 <i></i> '+taskIndex+' / '+routeTasks.length+'</div>'
      +'<h2 class="q">'+esc(t.prompt)+'</h2>'
      +'<div role="radiogroup" aria-label="任务答案选项" class="journal-options">'
      +t.options.map(function(o,i){return '<button type="button" class="option" role="radio" aria-checked="false" tabindex="'+(i===0?'0':'-1')+'" data-a="'+i+'">'+esc(o)+'</button>'}).join('')
      +'</div>'
      +'<div class="actions"><button class="btn" id="task-submit"'+(!done?' disabled':'')+'>'+(res?'重新提交':'提交路线任务')+'</button>'
      +(done?'':'<span class="muted">提交本场景理解动作后开放</span>')+'</div>'
      +'<div id="task-result" class="result'+(res?(ok?' good':' bad'):'')+'" role="status" aria-live="polite"'+(res?'':' hidden')+'>'
      +taskResultHtml(t,res)+'</div>'
      +'</section>';
  }

  /* 收尾：返回行程、当前状态、下一站 */
  var endcap='<div class="actionline endcap">'
    +'<a class="paperbtn" href="'+esc(routeLearningHash(rt.id))+'">← 返回'+esc(rt.name)+'行程</a>'
    +'<span class="journal-state"><span class="tag" data-scene-status="'+esc(id)+'">'+esc(rg.name)+' · 场景 · '+(done?'已完成':'未完成')+'</span>'
    +'<b data-scene-completion data-done role="status" aria-live="polite">'+esc(done?'已完成：已提交本场景理解动作。':'完成条件：提交本场景理解动作即可完成')+'</b></span>'
    +sceneNext(id,'cta')
    +'</div>';

  /* 收藏、答疑与笔记 */
  var extras='<div class="journal-extras">'
    +qaBlock(id)
    +'<div class="journal-side">'
      +'<div class="card journal-collect"><span class="tag">收藏</span><h3>把这个场景留下</h3>'
      +'<p class="muted">收藏、笔记与跟读录音都只保存在本机浏览器。</p>'
      +'<div class="journal-chips">'
      +'<button class="fav-chip'+(fav(id)?' on':'')+'" data-fav="'+esc(id)+'" data-fav-off="☆ 收藏场景" data-fav-on="★ 已收藏场景" aria-pressed="'+fav(id)+'">'+(fav(id)?'★ 已收藏场景':'☆ 收藏场景')+'</button>'
      +'<button class="fav-chip'+(fav(cid)?' on':'')+'" data-fav="'+esc(cid)+'" data-fav-off="☆ 收藏图文卡" data-fav-on="★ 已收藏图文卡" aria-pressed="'+fav(cid)+'" aria-label="收藏图文卡：'+esc(s.title)+'">'+(fav(cid)?'★ 已收藏图文卡':'☆ 收藏图文卡')+'</button>'
      +'</div></div>'
      +'<div class="card journal-note"><h3>探索笔记</h3>'
      +'<p class="muted">'+(note?'最后更新：'+fmtDate(note.at):'笔记仅保存在本机浏览器。')+'</p>'
      +'<textarea class="note-area" id="note-text" aria-label="场景笔记" placeholder="记下一条能支持判断的细节，或还没弄清的问题…">'+esc(note?note.text:'')+'</textarea>'
      +'<button class="btn secondary" data-note="'+esc(id)+'">'+(note?'更新笔记':'保存笔记')+'</button></div>'
    +'</div></div>';

  return '<div class="spage scene-journal scene-learning-card">'+crumb+scenehead+field
    +'<div class="fieldnotes">'+sound+interaction+'</div>'+taskCard+endcap+extras+'</div>';
}

/* 主审在桌面传入 desktop=true；移动端输出保持原样不变。 */
export function scenePage(id,desktop){
  if(desktop)return desktopScenePage(id);
  return mobileScenePage(id);
}
