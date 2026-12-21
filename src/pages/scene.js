import { taskSubmitted, routeCompletedAt, recordedTask, understandingFeedback, state, phraseLang, isDone, scene, region, phraseFor, taskFor, fav, fmtDate, esc, safeUrl, routeForScene } from '../store.js';
import { visitBack } from '../visit.js';
import { routeLearningHash } from '../route-links.js';
import { assetBadge } from '../asset-badges.js';
import { missingPage } from './missing.js';
import { playerMarkup } from '../audio/player.js';
import '../styles/journal-scenes.css';
import '../styles/station-book.css';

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

function understandingTone(s,steps){
  if(!steps.interaction||!Number.isInteger(steps.understandingChoice))return '';
  return steps.understandingChoice===s.understanding_answer?'correct':'incorrect';
}

function sceneNextAction(id){
  const rt=routeForScene(id), task=taskFor(id);
  const ids=rt.scene_ids;
  const ordered=ids.slice(ids.indexOf(id)+1).concat(ids.slice(0,ids.indexOf(id)));
  if(!isDone(id))return { label:'先提交本站理解题' };
  if(task&&!taskSubmitted(state.results[task.id]))return { href:'#scene/'+id+'/task', label:'去做文化任务 →' };
  const nextId=ordered.find(key=>!isDone(key)||!taskSubmitted(state.results[taskFor(key)?.id]));
  if(!nextId&&routeCompletedAt(rt.id))return { href:'#me', label:'查看路线成果 →' };
  const next=scene(nextId);
  if(next&&isDone(nextId))return { href:'#scene/'+nextId+'/task', label:'补交任务：'+shortTitle(next.title)+' →' };
  if(next)return { href:'#scene/'+nextId, label:'下一站：'+shortTitle(next.title)+' →' };
  return { href:routeLearningHash(rt.id), label:'查看行程进度 →' };
}

function sceneNext(id, className){
  const action=sceneNextAction(id);
  return '<a data-scene-next '+(taskSubmitted(state.results[taskFor(id)?.id])?'':'hidden ')+'class="'+className+'"'+(action.href?' href="'+esc(action.href)+'"':'')+'>'+esc(action.label)+'</a>';
}

export function syncSceneNext(id){
  const target=document.querySelector('[data-scene-next]');
  if(!target)return;
  const task=taskFor(id);
  const ready=isDone(id);
  const link=document.querySelector('[data-study-continue]');
  if(link)link.hidden=!ready;
  target.hidden=!taskSubmitted(state.results[task?.id]);
  const action=sceneNextAction(id);
  target.textContent=action.label;
  if(action.href)target.setAttribute('href',action.href);
  else target.removeAttribute('href');
}

// 顺序只影响 DOM；选择、存储与反馈始终使用原选项下标。
function optionButtons(options, attribute, chosen, order=options.map((_,i)=>i)){
  const active=order.includes(chosen)?chosen:order[0];
  return order.map(i=>'<button type="button" class="option'+(chosen===i?' selected':'')+'" role="radio" aria-checked="'+(chosen===i)+'" tabindex="'+(active===i?'0':'-1')+'" '+attribute+'="'+i+'">'+esc(options[i])+'</button>').join('');
}

function taskOptions(t,res){
  return optionButtons(t.options,'data-a',recordedTask(t,res)===t?res.answer:null);
}

function resultTone(t,res){
  const question=recordedTask(t,res);
  if(!question||!Number.isInteger(res.answer)||question.options[res.answer]===undefined)return '';
  return res.answer===question.answer?'good':'bad';
}

export function taskResultHtml(t,res){
  if(!res)return '';
  const question=recordedTask(t,res);
  const tone=resultTone(t,res);
  if(!tone)return '旧版或不完整记录，无法比较。可重新作答。';
  if(question!==t){
    return '<b>旧版任务 · '+(tone==='good'?'回答正确':'回答错误')+'</b> · '+fmtDate(res.at)+'<br>'+esc(question.prompt)+'<br>你的选择：'+esc(question.options[res.answer])+'<br>仅供回看，不计入新版作答次数。';
  }
  var ok=tone==='good';
  var attempts=res.attempts||1;
  if(ok)return '<b>回答正确</b><span class="muted">'+fmtDate(res.at)+' · 已记录本次提交</span><br>你的选择：'+esc(t.options[res.answer])+(t.explanation?'<br>'+esc(t.explanation):'');
  if(attempts<2||res.firstError){
    const hints={
      'task-cz-1':{
        0:'把画面裁到肩膀为止，手握的东西还在画面里吗？',
        1:'顺着另一侧的袖口往下找，裁剪线外还漏了什么？'
      },
      'task-cz-2':{
        1:'要判断迈步的先后，你还想看到这张照片之前或之后的哪一刻？',
        2:'想想怎样才能分辨鼓点的快慢，照片里能找到这种证据吗？'
      },
      'task-cz-3':{
        0:'讲完展品的来历，新生有机会试着跟上队友的动作吗？',
        2:'看完录像，如果新生总是慢半拍，谁能发现并帮他调整？'
      }
    };
    const hint=hints[t.id]?.[res.answer]||'请回看本页图文中的细节。';
    return '<b>再想想（第 1 次尝试）</b><span class="muted">'+fmtDate(res.at)+' · 已记录本次提交</span><br>你的选择：'+esc(t.options[res.answer])+'<br>提示：'+esc(hint)+'再试一次。';
  }
  return '<b>回答错误，再想想</b><span class="muted">'+fmtDate(res.at)+' · 已记录本次提交</span><br>你的选择：'+esc(t.options[res.answer])+'<br>正确答案：'+esc(t.options[t.answer])+'<br>'+esc(t.explanation);
}

function phraseReading(p){
  if(p.region_id==='region-cz'&&p.review_status==='pending_review'){
    const reading=p.reading&&p.reading!=='待母语者复核'?' · 读音：'+esc(p.reading):'';
    return '<b>潮汕话 · 待母语者复核</b>'+reading;
  }
  return '<b>读音：</b>'+esc(p.reading);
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
  return '<div class="card qa-card" id="qa-card"><h2>有疑问？问问这个场景</h2><p class="muted">回答只来自本场景的审核知识库，不接入生成式 AI，也不会调用外部服务。</p><form id="qa-form"><label class="sr-only" for="qa-input">输入你的问题</label><div class="qa-row"><input id="qa-input" type="text" autocomplete="off" placeholder="例如：'+esc(list[0].question)+'" maxlength="120"><button class="btn" type="submit">提问</button></div></form><div class="qa-suggest" role="group" aria-label="可以这样问">'+suggests+'</div><div id="qa-result" class="qa-result" role="status" aria-live="polite"></div><p class="muted" style="margin:10px 0 0">本场景知识库共 '+list.length+' 条审核问答。超出范围的问题会统一答复「当前内容暂未覆盖」。</p></div>';
}

function shortTitle(title){
  var t=String(title||'');var i=t.indexOf('：');return i>0?t.slice(0,i):t;
}

function journalFacts(rows,cols){
  if(!rows||!rows.length)return '';
  return '<div class="facts journal-facts" style="grid-template-columns:repeat('+cols+',minmax(0,1fr))">'+rows.map(function(r){
    return '<div class="fact"><b>'+esc(r[0])+'</b>'+esc(r[1])+'</div>';
  }).join('')+'</div>';
}
function soundPage(s,p){
  const id=s.id,en=phraseLang==='en';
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
  return '<article class="journal-sound">'

    +'<h2>'+esc(p.text)+'</h2>'
    +'<p class="reading">'+phraseReading(p)+'</p>'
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
}

const stations={
  'scene-cz-yingge-role':[2,'脸谱与英歌槌','看清一位舞者的脸，再数数两只手里各握着什么。','泥沟乡英歌表演者 · 深圳民俗摄影学会'],
  'scene-cz-yingge-team':[3,'锣鼓与队形','照片能看出站位。鼓点和起步先后，还需要哪些证据？','普宁英歌表演 · 普宁市人民政府门户网站'],
  'scene-cz-yingge-legacy':[4,'从学会到上场','一名新队员，怎样才能跟上整支队伍？','英歌练习场景参考图 · 非特定传承人记录']
};

const glyphs={
  back:'M21 12H3m7-7-7 7 7 7',
  image:'M3 4h18v16H3z M3 17l6-6 5 5 3-4 4 5 M16 8a1.5 1.5 0 1 0 0 .01',
  full:'M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6',
  zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M15 15l6 6 M7 10h6m-3-3v6',
  journal:'M6 3h14v18H6z M3 7h5m-5 5h5m-5 5h5 M11 8h5m-5 4h4',
  book:'M12 6Q6 3 2 5v15q4-2 10 1 6-3 10-1V5q-4-2-10 1v15',
  close:'M5 5l14 14M5 19 19 5',
  next:'M9 5l7 7-7 7'
};
function symbol(name){
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[name]}"/></svg>`;
}

function observation(s,rt,num){
  const back=visitBack();
  const backLabel=back.label.split(' · ')[0];
  const [lens,subject,guide,credit]=stations[s.id];
  const src=esc(safeUrl(s.cover_image));
  const nav=rt.scene_ids.map((id,i)=>`<a href="#scene/${esc(id)}" ${id===s.id?'aria-current="step"':''}>0${i+1} ${esc(shortTitle(scene(id).title))}</a>`).join('');
  return `<img class="yg-backdrop" src="${src}" alt="">
    <img class="yg-photo" data-lens="${lens}" src="${src}" alt="${esc(s.cover_caption)}">
    <div class="yg-shade"></div>
    <div class="yg-bar">
      <a href="${esc(back.hash)}" class="yg-glass yg-back journey-slip">${symbol('back')}${esc(backLabel)}</a>
      <details class="yg-stations">
        <summary class="yg-glass" title="切换站点"><span>潮汕 / ${esc(rt.name)}</span><i>第 ${num} 站 · 共 ${rt.scene_ids.length} 站</i></summary>
        <div class="navigator">${nav}<a href="${esc(routeLearningHash(rt.id))}">查看行程</a></div>
      </details>
      <div class="yg-tools">
        <button type="button" class="yg-glass" aria-haspopup="dialog" data-lens-open="${lens}" data-lens-original aria-label="查看原图">${symbol('image')}<span>查看原图</span></button>
        <button type="button" class="yg-glass" data-fullscreen aria-label="全屏" title="全屏">${symbol('full')}</button>
      </div>
    </div>
    <div class="yg-prompt">
      <div class="yg-topic">${subject}<button type="button" aria-haspopup="dialog" data-lens-open="${lens}">${symbol('zoom')}点图看细节</button></div>
      <h1>${esc(shortTitle(s.title))}</h1>
      <p>${guide}</p>
      <div class="yg-open">
        <button type="button" class="yg-paper journey-slip" data-study-open="understanding" aria-controls="scene-study" aria-expanded="false">${symbol('journal')}学习手记</button>
        <button type="button" class="yg-glass" data-study-open="story" aria-controls="scene-study" aria-expanded="false">${symbol('book')}读资料</button>
      </div>
    </div>
    <button type="button" class="yg-credit" data-lens-original aria-haspopup="dialog" data-lens-open="${lens}">${credit}${symbol('next')}</button>`;
}

function storyPage(s){
  const n=s.narrative;
  const source=s.source_url?`<a class="yg-source" href="${esc(safeUrl(s.source_url))}" target="_blank" rel="noopener noreferrer">阅读背景资料 ↗</a>`:'';
  return `<h2>${stations[s.id][1]}</h2>
    <p class="yg-reading">${esc(n.story)}</p>
    <p class="yg-caption">${assetBadge(s.cover_image)}${esc(s.cover_caption)}</p>
    <p class="yg-caption">${esc(n.source_note||'')} ${source}</p>
    <details class="journal-more">
      <summary>现场信息与环境声</summary>
      ${journalFacts([['地点',n.place],['人物',n.people],['物件',n.objects]],1)}
      <p class="muted">内容状态：${n.review_status==='reviewed'?'已审核（课程原型）':'待复核'}</p>
      ${playerMarkup(n.ambient_url,n.ambient_label||'环境声',n.ambient_note,true)}
    </details>
    <button type="button" class="btn" data-study-switch="understanding">去做理解题 →</button>`;
}

function notesPage(id){
  const s=scene(id),note=state.notes[id],cid='card:'+id;
  return '<div class="journal-extras"><div class="journal-side">'
      +'<div class="card journal-collect"><h3>把这个场景留下</h3>'
      +'<p class="muted">收藏、笔记与跟读录音都只保存在本机浏览器。</p>'
      +'<div class="journal-chips">'
      +'<button class="fav-chip'+(fav(id)?' on':'')+'" data-fav="'+esc(id)+'" data-fav-off="☆ 收藏场景" data-fav-on="★ 已收藏场景" aria-pressed="'+fav(id)+'">'+(fav(id)?'★ 已收藏场景':'☆ 收藏场景')+'</button>'
      +'<button class="fav-chip'+(fav(cid)?' on':'')+'" data-fav="'+esc(cid)+'" data-fav-off="☆ 收藏图文卡" data-fav-on="★ 已收藏图文卡" aria-pressed="'+fav(cid)+'" aria-label="收藏图文卡：'+esc(s.title)+'">'+(fav(cid)?'★ 已收藏图文卡':'☆ 收藏图文卡')+'</button>'
      +'</div></div>'
      +'<div class="card journal-note"><h3>探索笔记</h3>'
      +'<p class="muted">'+(note?'最后更新：'+fmtDate(note.at):'笔记仅保存在本机浏览器。')+'</p>'
      +'<textarea class="note-area" id="note-text" aria-label="场景笔记" placeholder="记下一条能支持判断的细节，或还没弄清的问题…">'+esc(note?note.text:'')+'</textarea>'
      +'<button class="btn secondary" data-note="'+esc(id)+'">'+(note?'更新笔记':'保存笔记')+'</button></div>'
    +'</div></div>'
    +'<button type="button" data-motion-toggle aria-pressed="false">减少动效</button>';
}

// 两种屏宽共用同一份题目、媒体节点和草稿，布局由视口实时决定。
export function scenePage(id,desktop){
  const s=scene(id),rt=routeForScene(id),p=s&&phraseFor(s.phrase_id),t=taskFor(id);
  if(!s||!rt||!stations[id]||!p||!t||!region(s.region_id))return missingPage('场景');
  const num=rt.scene_ids.indexOf(id)+1,done=isDone(id);
  const steps=state.sceneSteps[id]||{},res=state.results[t.id];
  var chosen=Number.isInteger(steps.understandingChoice)?steps.understandingChoice:-1;
  const illustration=['role','team','legacy'][num-1];
  var interaction='<article id="scene-interaction" class="journal-understanding">'
    +'<h2 class="station-heading"><img src="assets/stations/'+illustration+'-heading.webp" alt="'+esc(shortTitle(s.title))+'"></h2>'
    +'<h2 class="q">'+esc(s.understanding_prompt||'看完图文，选出最符合现场线索的一项。')+'</h2>'
    +'<div role="radiogroup" aria-label="理解动作选项" class="journal-options">'
    +optionButtons(s.understanding_options||[],'data-understanding',chosen,s.understanding_order)
    +'</div>'
    +'<div class="actions"><button class="btn station-submit" data-understanding-submit="'+esc(id)+'">'+(steps.interaction?'重新提交理解动作':'提交判断')+'</button>'
    +'<button type="button" class="yg-forward" data-study-continue data-study-switch="task" '+(done?'':'hidden')+'>文化任务 →</button></div>'
    +'<p class="msg" data-answer="'+understandingTone(s,steps)+'" role="status"  data-step-state="interaction">'+esc(understandingFeedback(s,steps))+'</p>'
    +'<p class="muted" data-scene-completion role="status">'+(done?'已完成：已提交本场景理解动作。':'提交理解题后即可进行文化任务。')+'</p>'
    +'<span class="sr-only" data-scene-status="'+esc(id)+'">潮汕 · 场景 · '+(done?'已完成':'未完成')+'</span>'
  +'</article>';

  const tone=resultTone(t,res);
  const taskCard='<section class="quiz" id="task-card">'
      +'<h2>'+esc(shortTitle(s.title))+'</h2>'
      +'<h2 class="q">'+esc(t.prompt)+'</h2>'
      +'<div role="radiogroup" aria-label="任务答案选项" class="journal-options">'
      +taskOptions(t,res)
      +'</div>'
      +'<div class="actions"><button class="btn station-submit" id="task-submit"'+(!done?' disabled':'')+'>'+(taskSubmitted(res)?'重新提交':'提交文化任务')+'</button>'
      +sceneNext(s.id,'yg-forward')+(done?'':'<span class="muted">提交本场景理解动作后开放</span>')+'</div>'
      +'<div id="task-result" class="result'+(tone?' '+tone:'')+'" role="status" aria-live="polite"'+(res?'':' hidden')+'>'
      +taskResultHtml(t,res)+'</div>'
      +'</section>';

  const pages=[
    ['understanding','理解题',interaction],
    ['task','文化任务',taskCard],
    ['story','资料',storyPage(s)],
    ['sound','跟读',soundPage(s,p)],
    ['note','笔记',notesPage(id)],
    ['qa','答疑',qaBlock(id)]
  ];

  const tabs=pages.map(([key,label])=>`<button type="button" data-study-page="${key}" aria-controls="yg-${key}" aria-pressed="false">${label}</button>`);
  const views=pages.map(([key,label,body])=>{
    const heading=key==='understanding'?'':`<div class="study-leaf-head" aria-hidden="true"><i class="journey-ribbon">${symbol('journal')}</i>第 ${num} 站 · ${label}</div>`;
    return `<section data-study-view="${key}" id="yg-${key}" aria-label="${label}" hidden>${heading}${body}</section>`;
  });
  return `<section class="scene-journal yg-${stations[id][0]}" data-scene-study="${esc(id)}">
    ${observation(s,rt,num)}
    <button type="button" class="station-art" data-lens-open="${stations[id][0]}" data-lens-original aria-haspopup="dialog" hidden>
      <img loading="lazy" src="assets/stations/${illustration}.webp" alt="${esc(shortTitle(s.title))}场景示意">
      <span>生成示意 · 查看原图 ↗</span>
    </button>
    <aside id="scene-study" class="yg-study station-book" aria-labelledby="yg-heading" hidden>
      <div class="yg-title"><span id="yg-heading">学习手记 · 第 ${num} 站</span>
        <button type="button" data-study-close>${symbol('close')}收起</button>
      </div>
      <div class="yg-tabs" role="group" aria-labelledby="yg-heading">${tabs.join('')}</div>
      <div class="yg-scroll">${views.join('')}</div>
    </aside>
  </section>`;
}
export function bindSceneStudy(root){
  const host=root?.matches('[data-scene-study]')?root:root?.querySelector('[data-scene-study]');
  if(!host)return ()=>{};
  const sheet=host.querySelector('.yg-study'),scroll=host.querySelector('.yg-scroll');
  const tabs=host.querySelectorAll('[data-study-page]'),views=host.querySelectorAll('[data-study-view]');
  const openers=host.querySelectorAll('[data-study-open]'),menu=host.querySelector('.yg-stations');
  let opener=openers[0],page='understanding';
  const controller=new AbortController(),{signal}=controller;
  function flip(key){
    // 收起跟读栏时同步停录，保留已录好的回放和笔记草稿。
    if(page==='sound'&&key!==page)host.querySelector('.rec-on')?.click();
    if(key!==page)host.querySelectorAll('audio').forEach(el=>el.pause());
    if(key)page=key;
    sheet.hidden=!key;
    host.querySelector('.station-art').hidden=key!=='understanding';
    host.classList.toggle('yg-studying',!!key);
    menu.open=false;
    openers.forEach(button=>button.setAttribute('aria-expanded',String(!!key)));
    views.forEach(view=>view.hidden=view.dataset.studyView!==key);
    tabs.forEach(tab=>tab.setAttribute('aria-pressed',String(tab.dataset.studyPage===key)));
    scroll.scrollTop=0;
    const focus=key?sheet.querySelector('[aria-pressed="true"][data-study-page]'):opener;
    focus.focus({preventScroll:true});
  }
  host.addEventListener('click',event=>{
    const target=event.target.closest('button,a');
    if(!menu.contains(event.target))menu.open=false;
    if(!target)return;
    const {studyOpen,studyPage,studySwitch}=target.dataset;
    if(studyOpen){
      opener=target;
      flip(studyOpen==='story'?'story':page==='story'?'understanding':page);
    }else if(studyPage||studySwitch)flip(studyPage||studySwitch);
    else if(target.hasAttribute('data-study-close'))flip(null);
    else if(target.matches('[data-understanding-submit],#task-submit,.qa-suggest-btn')){
      // 理解题由文档级委托保存，待正式反馈写入后再把它移入手记可视区。
      requestAnimationFrame(()=>{
        if(signal.aborted)return;
        const feedback=target.closest('[data-study-view]').querySelector('[data-step-state],#task-result,#qa-result');
        if(target.hasAttribute('data-understanding-submit')){
          const id=host.dataset.sceneStudy;
          feedback.dataset.answer=understandingTone(scene(id),state.sceneSteps[id]||{});
        }
        feedback?.scrollIntoView({block:'nearest'});
      });
    }
  },{signal});
  host.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||event.defaultPrevented)return;
    if(menu.open){
      menu.open=false;
      menu.querySelector('summary').focus();
    }else if(!sheet.hidden)flip(null);
  },{signal});
  // 权限在离开跟读页后才获准时，也不能让录音在隐藏面板中继续。
  const toggle=host.querySelector('[data-rec-act="toggle"]');
  const recording=new MutationObserver(()=>{
    if(toggle.classList.contains('rec-on')&&(sheet.hidden||page!=='sound'))toggle.click();
  });
  recording.observe(toggle,{attributes:true,attributeFilter:['class']});
  if(location.hash.endsWith('/task'))flip(isDone(host.dataset.sceneStudy)?'task':'understanding');
  return ()=>{controller.abort();recording.disconnect()};
}
