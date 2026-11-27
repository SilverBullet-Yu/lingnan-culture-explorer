import {state,esc,isDone,routes,routeForScene} from '../store.js';
import {TOPICS,TOPIC_ORDER,SCENE_TOPICS} from '../atlas/config.js';
import {desktopItinerary} from './route.js';
import {me} from './me.js';
import '../styles/h5-sections.css';

const headings={topics:['主题关卡 / 挑战选择','选择一类文化挑战','从一个感兴趣的问题出发，跟着场景寻找证据。'],route:['路线选择 / 主线任务','完成一条文化路线','选一条路线，逐站探索，再提交沿途的观察任务。'],me:['我的探索 / 个人档案','你的岭南探险档案','从上次停下的地方继续，回看留下的笔记与收藏。']};
const meter=(n,total)=>'<progress aria-label="完成进度" value="'+n+'" max="'+(total||1)+'"></progress>';
function topics(){
  const scenes=state.data.scenes,groups=TOPIC_ORDER.map(key=>({key,items:scenes.filter(s=>(s.topic||SCENE_TOPICS[s.id])===key)}));
  const active=groups.filter(g=>g.items.length),done=scenes.filter(s=>isDone(s.id)).length;
  const cards=active.map(({key,items})=>'<article class="h5-card"><span class="h5-tag">'+items.length+' 关</span><h2><a href="#topics/'+esc(key)+'">'+esc(TOPICS[key])+'</a></h2><p>'+esc(routeForScene(items[0].id)?.name||'场景挑战')+'</p><ul class="h5-stops">'+items.map((s,i)=>'<li><a href="#scene/'+esc(s.id)+'"><span>'+String(i+1).padStart(2,'0')+'</span>'+esc(s.title.split('：')[0])+'　›</a></li>').join('')+'</ul></article>').join('');
  const reserved=groups.filter(g=>!g.items.length).map(g=>'<a href="#topics/'+esc(g.key)+'">'+esc(TOPICS[g.key])+' ›</a>').join('');
  return '<div class="h5-layout"><div><div class="h5-grid">'+cards+'</div><div class="h5-panel reserved"><h3>筹备中的主题</h3>'+reserved+'</div></div><aside class="h5-side"><div class="h5-panel"><span class="h5-tag">挑战进度</span><h2>已完成 '+done+' / '+scenes.length+' 关</h2>'+meter(done,scenes.length)+'<p>打开任一场景可以查看观察任务。完成后，这里会更新。</p></div><a class="h5-panel h5-next" href="#regions">换个角度，按地区探索 →</a></aside></div>';
}
function itinerary(){
  const list=routes(),count=list.filter(r=>state.routeDone[r.id]).length;
  return '<div class="h5-layout"><div class="h5-grid pair">'+(list.map(desktopItinerary).join('')||'路线正在筹备中。')+'</div><aside class="h5-side"><div class="h5-panel"><span class="h5-tag">路线成果</span><h2>已点亮 '+count+' / '+list.length+' 条</h2>'+meter(count,list.length)+'<a href="#me">回看我的探索 →</a></div><div class="h5-panel"><h3>完成条件</h3><p>完成所选路线的全部场景，并提交这条路线的全部任务。任务可重做，不计排名。</p></div></aside></div>';
}
export function h5Section(key){
  const [label,title,intro]=headings[key];
  return '<section class="h5-stage" data-h5-page="'+key+'"><div class="h5-intro"><span>'+label+'</span><h1>'+title+'</h1><p>'+intro+'</p></div>'+(key==='topics'?topics():key==='route'?itinerary():me('h5'))+'</section>';
}
