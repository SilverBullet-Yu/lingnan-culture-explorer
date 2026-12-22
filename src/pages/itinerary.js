import './itinerary.css';
import { esc, isDone, routeById, state, safeUrl } from '../store.js';
import { architectureCompareHash, architectureReadingHash, architectureRouteHash, observationId, yinggeRouteId } from '../route-links.js';
import { architectureDescriptor } from './guangzhou-architecture.js';
import { banner, sequence, outcome, noteBlock, info } from './route-paper.js';
import { routeDescriptor } from './route.js';
import { missingPage } from './missing.js';
import { visit, visitBack } from '../visit.js';

const trips = {
  gz: {
    city: '广州', place: '西关 · 恩宁路', title: '建筑与街巷', photo: 'assets/guangzhou-explore/street.webp',
    question: '两处建筑都能走进去，走法一样吗？', hint: '观察两站，再写一段比较。', start: '从骑楼开始',
    prompts: ['沿柱廊找路', '从前场入门']
  },
  cs: {
    city: '潮汕', place: '普宁 · 英歌上场前', title: '英歌上场前', photo: 'assets/explore/cs.webp',
    question: '一支队伍怎样从学槌练到一起上场？', hint: '每站先看图文，再做一次判断和一项任务。', start: '从首站开始',
    prompts: ['看脸谱与双槌', '辨站位与节奏', '读排练记录']
  }
};
const paths = {
  back: 'M21 12H3m7-7-7 7 7 7', go: 'M3 12h18m-7-7 7 7-7 7', more: 'm9 5 7 7-7 7',
  book: 'M2 4q5-2 10 0 5-2 10 0v16q-5-2-10 0-5-2-10 0zM12 4v16',
  edit: 'M3 7v14h14v-6M7 17l1-5L18 2l4 4-10 10zM15 5l4 4',
  note: 'M6 3h14v18H6zM3 7h5M3 12h5M3 17h5M11 7h5M11 11h3',
  full: 'M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6',
  exit: 'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6', close: 'M5 5l14 14M5 19 19 5'
};
const icon = key => `<svg class="trip-${key}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;

function actionLabel(label, trip) {
  if (label === '开始第一站') return trip.start;
  if (label === '写路线小结') return '写对比小结';
  return label;
}

function stationLink(stop, index) {
  const active = visit().station?.split('/task')[0] === stop.href;
  return `<div class="gz-tile"><a class="gz-action" href="${esc(stop.href)}"${active ? ' aria-current="step"' : ''}>
    <span class="trip-thumb"><img src="${esc(stop.image)}" alt=""><i>${String(index + 1).padStart(2, '0')}</i></span>
    <span class="trip-copy"><small>${stop.prompt}</small><span class="trip-title">${esc(stop.title)}${icon('more')}</span>
    <span class="trip-state">${esc(stop.status)}</span></span></a></div>`;
}

function sheet(key, title, pages, open) {
  const [place, left, right] = pages;
  return `<dialog class="trip-sheet" data-trip-sheet="${key}" aria-label="${title}"${open ? ' data-trip-current' : ''}>
    <div class="trip-spread">
      <section class="trip-verso">
        <div class="trip-running"><i class="journey-ribbon" aria-hidden="true">${icon('book')}</i>岭南游纪<span>${place}</span></div>
        <div class="trip-album">${left}</div>
      </section>
      <div class="trip-hinge" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <section class="trip-recto">
        <div class="trip-binding"><span>${icon(key === 'reading' ? 'book' : 'note')}${title}</span><button type="button" data-trip-close aria-label="收起${title}">${icon('close')}</button></div>
        <div class="trip-leaf">${right}</div>
      </section>
    </div></dialog>`;
}

function albumTitle(title, mark) {
  return `<h2 class="trip-inscription">${title}<span aria-hidden="true">${mark}</span></h2>`;
}

// 示意图和街段照片分开标注，不将两者作为改造前后的影像证据。
function readingPages(street) {
  const reading = state.data.architecture_reading;
  const album = albumTitle('骑楼下的街巷', '西关') + `
    <figure class="trip-plate"><img src="${esc(reading.cover_image)}" alt="${esc(reading.cover_caption)}">
      <figcaption>${esc(reading.cover_caption)}</figcaption></figure>
    <div class="trip-glimpse"><img src="${esc(street.image)}" alt="${esc(street.alt)}">
      <div><b>恩宁路街段实拍</b><p>从街对面望过去，找一找连成一线的柱廊。</p>
      <small>${street.credit}</small></div></div>`;
  const article = `<details class="gz-compare" id="enning-reading" aria-labelledby="enning-reading-title" open>
    <summary id="enning-reading-title">${esc(reading.title)}</summary>
    <p>补充阅读，不计入路线任务或学习进度。</p>
    <div class="trip-prose">${reading.story.split(/(?=2016 年起|咖啡店、)/).map(part => `<p>${esc(part)}</p>`).join('')}</div>
    <details class="trip-meta"><summary>报道出处与图片说明</summary><p>${esc(reading.source_note)}</p></details>
    <a class="trip-source" href="${esc(safeUrl(reading.source_url))}" target="_blank" rel="noopener noreferrer">阅读报道原文 ↗</a>
    <img class="trip-sketch" src="assets/folio/arcade.webp" alt="">
  </details>`;
  return ['广州 · 恩宁路', album, article];
}

function observationStatus(id) {
  return isDone(observationId(id)) ? '已观察' : '实拍 · 建筑模型';
}

function journalContent(d, stops, architecture) {
  const trip = architecture ? trips.gz : trips.cs;
  const gallery = stops.map(stop => `<a href="${esc(stop.href)}">
    <img src="${esc(stop.image)}" alt="${esc(stop.alt)}">
    <div><p class="gz-kicker" data-stop-kicker="${esc(stop.id)}">${esc(stop.kicker)}</p>
      <strong>${esc(stop.title)}${icon('more')}</strong><span>${esc(architecture ? stop.desc : stop.prompt)}</span>
      ${architecture ? '' : `<small>${esc(stop.status)}</small>`}</div></a>`).join('');
  const album = albumTitle(trip.title, architecture ? '广府' : '潮汕') +
    `<p class="trip-question">${trip.question}</p><div class="trip-pair">${gallery}</div>` +
    sequence({...d, cta:null});
  const result = outcome(d) + (architecture ? '' : '<aside class="gz-note card">' + noteBlock(d.note) + '</aside>' + banner(d));
  const metadata = `<details class="trip-meta"><summary>行程资料与图片出处</summary>
    <p>${d.proposition}</p>
    ${stops.map(stop => `<p><b>${esc(stop.title)}</b> · ${stop.credit}</p>`).join('')}
    ${info({...d, note:null})}</details>`;
  return [architecture ? '广州 · 两站观察' : '普宁 · 三站回顾', album, result + metadata];
}

export function itinerary(kind, hash) {
  const trip = trips[kind], architecture = kind === 'gz';
  const route = architecture ? null : routeById(yinggeRouteId);
  if (!architecture && !route) return missingPage('路线');
  const d = architecture ? architectureDescriptor(hash === architectureReadingHash) : routeDescriptor(route);
  const stops = d.stops.map((stop, i) => ({
    ...stop, prompt:trip.prompts[i],
    title:stop.id === 'arcade-typical' ? '恩宁路骑楼' : stop.title,
    status:architecture ? observationStatus(stop.id) : stop.status
  }));
  const done = stops.filter(stop => isDone(architecture ? observationId(stop.id) : stop.id)).length;
  const nextHref = d.cta?.href || (architecture ? architectureCompareHash : '#me');
  const label = actionLabel(d.cta?.label || (architecture ? '看对比小结' : '查看探索成果'), trip);
  const journal = journalContent(d, stops, architecture);
  const reading = d.reading ? sheet('reading', '街区选读', readingPages(stops[0]), hash === architectureReadingHash) : '';
  const actions = architecture
    ? (reading ? `<a data-trip-open="reading" href="${architectureReadingHash}">${icon('book')}街区选读</a>` : '')
      + `<a data-trip-open="compare" href="${architectureCompareHash}">${icon('edit')}对比小结</a>`
    : `<button type="button" aria-haspopup="dialog" data-trip-open="notes">${icon('note')}学习手记</button>`;
  const backText = esc(d.backLabel.split(' · ')[0]);
  const top = `<div class="trip-bar">
      <a class="regions-paper-button journey-slip" href="${esc(d.backHash)}">${icon('back')}${backText}</a>
      <span>${trip.city} <i>／</i> 行程 <b data-trip-count>${done} / ${stops.length}</b></span>
      <button type="button" data-fullscreen aria-label="进入全屏" title="进入全屏">${icon('full')}${icon('exit')}</button>
    </div>`;
  const gap = '<span class="trip-dash" aria-hidden="true"></span>';
  const panel = sheet(architecture ? 'compare' : 'notes', architecture ? '建筑与街巷 · 对比小结' : '英歌上场前 · 学习手记', journal, hash === architectureCompareHash);
  const main = `<div class="trip-main">
      <div class="trip-place">${trip.place}</div><h1>${trip.title}</h1><p>${trip.question}</p>
      <div class="gz-stops">${stops.map(stationLink).join(gap)}</div>
      <div class="trip-foot">${actions}<span>${trip.hint}</span>
        <a class="trip-start journey-slip" data-route-next href="${esc(nextHref)}">${esc(label)}${icon('go')}</a>
      </div>
    </div>`;
  const caption = trip.place + ' · 教学情境示意';
  return `<section class="trip-page gz-paper" data-trip="${kind}">
    <img class="trip-world" src="${trip.photo}" alt="${esc(caption)}">
    ${top}${main}${reading}${panel}
  </section>`;
}

// 主站同步纸页后，只更新与观察相关的外层控件，保留输入和光标。
function watchArchitecture(page) {
  const observer = new MutationObserver(() => {
    const {stops, cta} = architectureDescriptor();
    const done = stops.filter(stop => isDone(observationId(stop.id))).length;
    page.querySelector('[data-trip-count]').textContent = done + ' / ' + stops.length;
    page.querySelectorAll('.trip-state').forEach((el, i) => {
      el.textContent = observationStatus(stops[i].id);
    });
    const next = page.querySelector('[data-route-next]');
    next.href = cta?.href || architectureCompareHash;
    next.firstChild.textContent = actionLabel(cta?.label || '看对比小结', trips.gz);
  });
  observer.observe(page.querySelector('[data-route-progress]'), {childList:true});
  return observer;
}

export function bindItinerary(root) {
  const page = root.matches('.trip-page') ? root : root.querySelector('.trip-page');
  if (!page) return () => {};
  const notes = page.querySelector('[data-trip-open="notes"]');
  const current = page.querySelector('[data-trip-current]');
  const observer = page.dataset.trip === 'gz' ? watchArchitecture(page) : null;
  const close = dialog => {
    if (dialog === current) {
      const fromIndex = visit().entry?.target === location.hash;
      location.hash = fromIndex ? visitBack().hash : architectureRouteHash;
    }
    else dialog.close();
  };
  if (notes) page.querySelector('.gz-note .muted').setAttribute('role', 'status');
  if (notes) notes.onclick = () => page.querySelector('[data-trip-sheet="notes"]').showModal();
  for (const dialog of page.querySelectorAll('.trip-sheet')) {
    dialog.querySelector('[data-trip-close]').onclick = () => close(dialog);
    dialog.oncancel = event => { event.preventDefault(); close(dialog); };
    dialog.onclick = event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close(dialog);
    };
  }
  if (current) {
    current.showModal();
    current.querySelector('#enning-reading > summary')?.focus({preventScroll:true});
  }
  return () => {
    observer?.disconnect();
    page.querySelector('.trip-sheet[open]')?.close();
  };
}
