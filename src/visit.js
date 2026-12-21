/* 只在本页历史条目保留返回位置。复制裸链接不会携带来源，也不写学习记录。 */
import { architectureRouteHash, architectureCompareHash, architectureReadingHash, architectureStops, buildingHash, places, yinggeRouteHash, guangzhouRegionHash } from './route-links.js';

const home = '#home';
const table = '#food-quiz';
const workshop = '#workshop';
const yinggeStop = hash => /^#scene\/scene-cz-yingge-(role|team|legacy)(\/task)?$/.test(hash);
const stops = architectureStops.map(stop => buildingHash(stop.id));
const itinerary = [architectureRouteHash, architectureCompareHash, architectureReadingHash];
const atStop = hash => stops.includes(hash) || yinggeStop(hash);
const onRoute = hash => itinerary.includes(hash) || hash === yinggeRouteHash;
const isEmbed = hash => hash === table || hash === workshop;
const origins = new Map([
  [home, '返回地图'], ...Object.values(places).map(p=>[p.href, '返回'+p.name]), ['#region/region-cz','返回潮汕地区'], [guangzhouRegionHash, '返回广州地区'],
  ['#regions', '返回图录'], ['#route', '返回图录'], ['#me', '返回我的探索'], ['#topics', '返回图录'], ['#topics/food', '返回图录'], ['#topics/craft', '返回图录'],
  ['#topics/nature','返回图录'], ['#topics/dialect','返回图录'], ['#topics/history','返回图录'], ['#topics/folk','返回民俗主题'], ['#topics/architecture', '返回建筑主题'], ['#culture/guangfu', '返回广府文化'],
  ['#culture/chaoshan', '返回潮汕文化'], ['#culture/kejia', '返回客家文化']
]);
const current = () => location.hash || home;
const saved = () => history.state?.visit?.hash === current() ? history.state.visit : null;
let active = saved() || { hash: current(), city: places[current()]?.code };
export const visit = () => active;
export function rememberVisit(fields) {
  active = { ...active, ...fields };
  history.replaceState({ ...history.state, visit:active }, '');
}

// 到访会在最近活动里插入同址链接，回焦序号只在原分组内计算。
function recordGroup(link) {
  if (!link.closest('.field-records')) return '';
  if (link.closest('.guide-activity')) return 'activity';
  if (link.closest('[data-recent]')) return 'answers';
  if (link.closest('[data-learning]')) return 'learning';
  if (link.closest('.grid.cols2')) return 'favorites';
  return 'records';
}

function matchingEntries(root, target, group) {
  const links = root.querySelectorAll(group ? '.field-records a' : 'a');
  return [...links].filter(a => a.hash === target && recordGroup(a) === group);
}

// 保存真实点击的入口，而不是根据 referrer 或上一站猜测。新标签和复制链接不继承。
export function captureEntry(event) {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.target === '_blank') return;
  const target = link.hash;
  if (target === home && current() === '#me' && link.dataset.clue) {
    rememberVisit({city:link.dataset.clue,map:undefined});
    return;
  }
  if(current()===home){
    const stage=document.querySelector('.immersive-home .atlas-stage');
    if(stage?.paperView)rememberVisit({map:stage.paperView});
  }
  if (!atStop(target) && !onRoute(target) && !isEmbed(target)) return;
  if (onRoute(current()) && atStop(target)) {
    rememberVisit({station:target});
  } else if (current() === home) {
    // 首页顶栏也能直达广州建筑，不经过城市标记。
    rememberVisit({map:document.querySelector('.immersive-home .atlas-stage')?.paperView, city:yinggeStop(target) || target === yinggeRouteHash ? '445200' : target === workshop ? '441600' : target === table ? visit().city : '440100'});
  } else if (origins.has(current()) && current() !== home && !places[current()]) {
    const choice = document.querySelector('[data-field-choice][aria-pressed=true]')?.dataset.fieldChoice;
    const topic = document.querySelector('[data-culture-topic][aria-pressed=true]')?.dataset.cultureTopic;
    // 原书签在完成一站后会改指下一站或小结，不能只靠旧 href 回焦。
    const bookmark = current() === '#me' && !!link.closest('[data-resume]');
    const progress = link.matches('#lh-progress .lh-continue');
    const records = recordGroup(link);
    const recordIndex = records ? matchingEntries(document, target, records).indexOf(link) : 0;
    rememberVisit({entry:{target, choice, topic, bookmark, progress, records, recordIndex, y:document.querySelector('.book-pages')?.scrollTop ?? window.scrollY}});
  }
}

export function enterVisit() {
  const previous = active;
  const hash = current();
  const existing = saved();
  if (existing) { active = existing; return; }
  const from = previous.hash;
  const map = previous.map;
  active = {hash,map};
  if(hash==='#atlas' && /^#(regions|region\/[^/]+|culture\/[^/]+)$/.test(from)){
    rememberVisit({map,atlasSource:from});
  } else if(from==='#atlas'&&previous.atlasSource===hash){
    rememberVisit({map,returnToMap:true});
  } else if (hash === home && (previous.city||map)) {
    rememberVisit({map,city:previous.city});
  } else if (places[hash]) {
    const returning = previous.from === hash;
    rememberVisit({map,city:places[hash].code,pick:returning ? previous.pick : '',note:returning && previous.note});
  } else if (atStop(hash) || onRoute(hash) || isEmbed(hash)) {
    const wasStop = atStop(from), wasRoute = onRoute(from);
    const isYingge = h => yinggeStop(h) || h === yinggeRouteHash;
    if (!isEmbed(hash) && (wasStop || wasRoute) && isYingge(hash) === isYingge(from)) {
      // 从行程出发时只记第一次选站；换站和刷新都不能改写它。
      const sheet = hash===architectureRouteHash && (from===architectureReadingHash || from===architectureCompareHash);
      rememberVisit({...previous,hash,station:wasRoute && atStop(hash) ? hash : previous.station,
        sheet:sheet ? (from===architectureReadingHash?'reading':'compare') : undefined});
    } else if (from === home && previous.city) {
      rememberVisit({from, map, city:previous.city});
    } else if (places[from] && previous.pick === (hash === table ? 'food' : 'local')) {
      rememberVisit({from,map,city:previous.city,pick:previous.pick,note:previous.note});
    } else if (previous.entry?.target === hash && origins.has(from)) {
      rememberVisit({from,map,entry:previous.entry});
    }
  } else if (hash === '#me' && previous.city) {
    rememberVisit({map,city:previous.city});
  } else if (previous.from === hash && previous.entry) {
    rememberVisit({map,entry:previous.entry});
  } else if(map){
    rememberVisit({map});
  }
}

export function visitBack() {
  if (yinggeStop(current()) && active.station) return {hash:yinggeRouteHash,label:'返回路线'};
  if (stops.includes(current()) && active.station) return {hash:architectureRouteHash,label:'返回建筑路线'};
  const hash = origins.has(active.from) ? active.from : home;
  const topic = places[hash] ? ' · ' + (current() === table ? '地方饮食' : places[hash].local) : '';
  return {hash, label:origins.get(hash) + topic};
}

// 索引和文化圈的筛选不是 URL 的一部分，先复原面板，再把焦点交还给原入口。
export function restoreEntry(root) {
  if (places[current()]) {
    const spot = [...root.querySelectorAll('[data-spot]')].find(item => item.dataset.spot === active.pick);
    (spot?.querySelector('.pin') || root.querySelector('.gz-explore .back'))?.focus({preventScroll:true});
    return true;
  }
  // 明确前往小结或选读时，由相应操作接收焦点；只有回到行程本身才复原选站。
  if(current()===architectureRouteHash && active.sheet){
    const trigger=root.querySelector('[data-trip-open='+active.sheet+']');
    if(trigger){trigger.focus({preventScroll:true});return true;}
  }
  if ((current() === architectureRouteHash || current() === yinggeRouteHash) && active.station) {
    const link = [...root.querySelectorAll('.gz-stops a')].find(a => a.hash === active.station.split('/task')[0]);
    if (link) { link.focus(); link.scrollIntoView({block:'center'}); return true; }
  }
  const entry = active.entry;
  if (!entry || !origins.has(current())) return false;
  const controls = root.querySelectorAll('[data-field-choice], [data-culture-topic]');
  for (const button of controls) {
    const key = button.dataset.fieldChoice || button.dataset.cultureTopic;
    if ((key === entry.choice || key === entry.topic) && button.getAttribute('aria-pressed') !== 'true') button.click();
  }
  // 顶栏挂在正文之外；个人页成果与左侧书签可能指向同一地址。
  let link;
  if (entry.progress) link = document.querySelector('#lh-progress .lh-continue');
  else if (entry.bookmark) link = root.querySelector('[data-resume] a') || root.querySelector('.regions-note-foot a');
  else {
    const matches = matchingEntries(root, entry.target, entry.records);
    link = matches[entry.recordIndex] || matches[0];
  }
  if (!link) return false;
  for(let panel=link.closest('details');panel;panel=panel.parentElement?.closest('details'))panel.open=true;
  const pages = root.querySelector('.book-pages');
  if (pages) pages.scrollTop = entry.y;
  else window.scrollTo(0,entry.y);
  link.focus({preventScroll:true});
  return true;
}
