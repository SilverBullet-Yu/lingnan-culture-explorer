/* 展示层只消费当前局与题库数据，不参与抽题、判定或存档。 */
import { RECIPES, RECIPE_MAP, REGIONS, displayNameOf } from '../data/recipes.js';
import { folioArt } from '../../folio-art.js';

export const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const art = new Map();
for (const [sheet, names] of [
  ['ingredients', ['豆腐', '猪肉', '蒜末', '虾', '米', '玉米', '青菜']],
  ['pantry', ['面粉', '海鱼', '腌菜', '茄子', '笋干', '牛肉', '鸡蛋', '腌汁酱料', '蜜汁腌料', '艾叶', '萝卜干', '萝卜']],
]) {
  names.forEach((name, i) => {
    art.set(name, `<span class="ingredient ${sheet}" aria-hidden="true" style="--x:${100 * i / (names.length - 1)}%"></span>`);
  });
}

// 开场的观察问题与答对后能翻到的线索配对，不影响抽题。
const introductions = {
  'yuefu-xiajiao': {
    place: '广州 · 西关', seal: '早茶', caption: '一盅两件', origin: '西关茶楼',
    art: folioArt.gz.dish, title: '一笼虾饺',
    question: '隔着薄薄的饺皮，<br>你能看见哪种颜色的馅？',
    clue: '蒸笼里的粉红色', note: '透过半透明的饺皮，可以看见粉红的虾仁。',
  },
  'chaoshan-guotiao': {
    place: '潮汕 · 普宁', seal: '街市', caption: '街边米香', origin: '普宁街市',
    art: folioArt.cs.dish, title: '一碗粿条',
    question: '看看碗里白色的粿条，<br>它是圆的，还是宽扁的？',
    clue: '米浆也能切成条', note: '把米浆蒸成薄片，再切成宽扁的粿条。',
  },
  'hakka-niangdoufu': {
    place: '河源 · 和平', seal: '家宴', caption: '客家风味', origin: '和平家宴',
    art: folioArt.hy.dish, title: '一盘酿豆腐',
    question: '看金黄的豆腐块，<br>肉馅藏在哪儿？',
    clue: '豆腐也能包住馅', note: '豆腐中间挖个小窝，把肉馅填进去，这一步叫“酿”。',
  },
};

// 其余菜沿用各自的题库短注和菜图，索引只摘出一个观察点。
const clues = {
  'chaoshan-yufan': '当饭吃的海鱼', 'chaoshan-luzhurou': '家传的卤水',
  'chaoshan-yuwan': '鱼肉越捶越弹', 'chaoshan-zaxian': '白粥旁的小菜',
  'chaoshan-shaguozhou': '海鲜入粥慢熬', 'chaoshan-zhaxiabing': '虾外裹一层粉浆',
  'chaoshan-yanxia': '海鲜配腌汁', 'yuefu-changfen': '薄透的米浆皮',
  'yuefu-chashao': '烧腊里的蜜香', 'yuefu-baizhuocaixin': '白灼留住清鲜',
  'yuefu-hefen': '干炒牛河里的“河”', 'yuefu-laohuotang': '一锅汤慢熬几小时',
  'yuefu-yutoudoufutang': '奶白的鱼汤', 'yuefu-xiajiangqiezi': '茄子配虾酱',
  'yuefu-xianxiayuntun': '薄皮裹鲜虾', 'hakka-meicai': '耐存放的梅菜',
  'hakka-ban': '过节待客的粄', 'hakka-sungan': '鲜笋晒干再焖肉',
  'hakka-niangqiezi': '茄子里也能酿馅', 'hakka-doufuban': '米浆和豆腐一起蒸',
  'hakka-qingcaidoufu': '青菜豆腐一锅鲜',
};

function dishNote(recipe) {
  const intro = introductions[recipe.id];
  return {
    image: intro?.art || recipe.image,
    clue: intro?.clue || clues[recipe.id] || recipe.difficulty,
    note: intro?.note || recipe.culture,
  };
}

function ingredients(recipe) {
  return recipe.ingredients.map(name => `<span>${art.get(name)}${name}</span>`).join('');
}

export function opening(state, back, intro) {
  const demo = intro || RECIPE_MAP['yuefu-xiajiao'];
  const { place, seal, caption, origin, art: illustration, title, question } = introductions[demo.id];
  return `<section class="scene start">
    <div class="table-actions">${back}</div>
    <div class="mat"></div><div class="tea"></div><div class="sticks"></div>
    <figure class="print">
      <img src="${demo.image}" alt="${demo.name}">
      <figcaption>${caption} · ${demo.name} <i class="origin">${origin}</i></figcaption>
    </figure>
    <article class="journal"><div class="paper">
      <header><b class="ribbon journey-ribbon">${icon('book')}</b>食桌手记<span>${intro ? place : '岭南游纪'}</span></header>
      ${intro ? `<div class="title"><h1>岭南食桌</h1><em class="stamp">${seal}</em></div>` : '<h1 class="generic">岭南美食合成猜菜</h1>'}
      <div class="glance">
        <img class="doodle" src="${illustration}" alt="">
        <div><h2>${intro ? title : '今天做哪道菜？'}</h2>
          <p>${intro ? question : '看点菜单，挑够食材，再选灶台。'}</p></div>
      </div>
      <div class="instructions">
        <b>下一道，轮到你掌勺</b>
        <p>${intro ? '看点菜单，挑食材，再选灶台。' : '点选或拖动食材，放进空碟。'}<br>${intro?.region ? '这一桌只上' + intro.region + '菜。' : '广府、潮汕、客家菜都会上桌。'}</p>
      </div>
      <div class="begin">
        <button class="primary" id="btn-start">${icon('clock')}${state.participated || state.unlocked.size ? '再开一局' : '开席'} · 60 秒</button>
        <div><button data-act="help" aria-haspopup="dialog">${icon('help')}玩法说明</button>
          <button id="btn-gallery-start">${icon('book')}美食图鉴</button></div>
      </div>
    </div></article>
    <dialog class="rules journey-panel" aria-labelledby="help-title">
      <h2 id="help-title">玩法说明</h2>
      <p>看点菜单，点选食材或拖入空碟。点已放入的食材可以撤回。放满后选一个灶台，再点“合成这道菜”。</p>
      <h3>以${demo.name}为例</h3>
      <div class="example">${demo.ingredients.map(name => `<span class="tut-chip">${art.get(name)}<i>${name}</i></span>`).join('')}
        <span>选</span><strong class="tut-stove on">${demo.region}灶台</strong></div>
      <p>开局 60 秒。答对后解锁这道菜，加 8 秒，最多 60 秒。首道答对得 100 分，连对第 2 道得 120 分，第 3 道得 150 分，从第 4 道起每道得 200 分。</p>
      <p>答错扣 30 分，最低 0 分，连击清零，不额外扣时间。退出本局不结算。</p>
      <form method="dialog"><button class="primary" autofocus>${icon('done')}知道了</button></form>
    </dialog>
  </section>`;
}

export function playing(state, time) {
  const { target, slots, hand, selectedStove } = state;
  const name = displayNameOf(target);
  const remaining = slots.filter(item => item === null).length;
  const next = remaining ? `还差 <b>${remaining}</b> 份食材<br><small>点选食材，放进空碟</small>`
    : selectedStove ? `已选${selectedStove}灶台，<br>可以合成了。` : '食材已齐，<br>请选择灶台。';
  const cards = hand.map((item, i) => `<button class="dish ing-card" data-hand="${i}" data-act="hand">
    ${art.get(item)}<b class="label">${item}</b></button>`).join('');
  const plates = slots.map((item, i) => `<button class="dish slot ${item ? 'filled' : 'empty'}" data-slot="${i}" data-act="slot"
    aria-label='${item ? '撤回' + item : '空碟 ' + (i + 1)}'>
    ${item ? art.get(item) : '<strong>＋</strong>'}<b>${item || '放这里'}</b></button>`).join('<span aria-hidden="true">＋</span>');
  const stoves = REGIONS.map(({ id, label }) => `<button class="stove" data-act="stove" data-region="${id}" aria-pressed="${selectedStove === id}">
    ${icon('flame')}${label}</button>`).join('');
  return `<section class="scene playing">
    <div class="table-actions">
      <button class="back tag exit-btn journey-slip" data-act="exit" aria-label="退出本局" aria-haspopup="dialog">${icon('back')}退出<span>本局</span></button>
    </div>
    <div class="stats tag">
      <span class="stat time${state.timeLeft <= 10000 ? ' low' : ''}" id="stat-time" role="timer" aria-label="剩余时间">${icon('clock')}<span>剩余</span> <b>${time}</b></span>
      <span class="stat">分数 <b>${state.score}</b></span><span class="stat">连击 <b>×${state.combo}</b></span>
      <span class="stat">答对 <b>${state.correctCount}</b></span>
    </div>
    <article class="order"><div class="ticket">
      <header>点菜单 <span class="round">第 ${state.correctCount + 1} 题</span></header>
      <div class="title" style="--letters:${name.length}"><h1 class="dish-name">${name}</h1><em class="stamp">${target.difficulty}</em></div>
      <img class="target-img" src="${target.image}" alt="${name}">
      <div class="guidance"><p role="status">${next}</p><div class="toast" role="status"></div></div>
    </div></article>
    <div class="workbench">
      <header><h2>食材篮</h2><span>点一下，或拖到空碟里</span></header>
      <div class="basket bag" data-size="${hand.length}">${cards}</div>
      <header><h2>备菜碟　${slots.length - remaining} / ${slots.length}</h2><span>点碟里的食材可放回</span></header>
      <div class="slots" data-size="${slots.length}">${plates}</div>
      <div class="cook">
        <div class="stoves"><span class="pick">选灶台</span>${stoves}</div>
        <button class="primary submit-btn${remaining || !selectedStove ? ' waiting' : ''}" data-act="submit">${icon('bowl')}合成这道菜</button>
      </div>
    </div>
  </section>
  <dialog class="exit-dialog journey-panel" aria-labelledby="exit-title">
    <h2 id="exit-title">退出本局？</h2>
    <p>已收入图鉴的菜会保留。本局不结算，也不更新最高分。</p>
    <form method="dialog">
      <button value="leave">${icon('back')}退出本局</button>
      <button value="stay" class="primary" autofocus>${icon('clock')}继续答题</button>
    </form>
  </dialog>`;
}

export function result(state, back) {
  const dishes = [...new Map(state.answered.map(recipe => [recipe.id, recipe])).values()];
  const menu = dishes.map(d => `<figure class="answered-item">
    <img src="${d.image}" alt="${d.name}">
    <figcaption><small>${d.region}</small><h3>${d.name}</h3>${dishNote(d).note}</figcaption>
  </figure>`).join('');
  return `<section class="scene result result-big">
    <div class="table-actions">${back}</div>
    <div class="mat"></div><div class="sticks"></div>
    <article class="journal"><div class="paper">
      <header><b class="ribbon journey-ribbon">${icon('bowl')}</b>食桌手记<span role="status">${state.unsaved ? '本局记录未完整保存' : '本局结算'}</span></header>
      <h1>${dishes.length ? '这一桌好味' : '本局结束'}</h1>
      <div class="score-line"><span class="score"><strong>${state.score}</strong> 分</span>
        ${state.newRecord ? '<em class="stamp">新纪录</em>' : ''}</div>
      <dl class="result-stats">
        <div><dt>最高连击</dt> <dd>×${state.bestCombo}</dd></div>
        <div><dt>累计答对</dt> <dd>${state.correctCount} 次</dd></div>
        <div><dt>做出菜品</dt> <dd>${dishes.length} 道</dd></div>
        <div><dt>历史最高</dt> <dd>${state.highScore} 分</dd></div>
      </dl>
      <div class="begin">
        <button class="primary" data-act="restart">${icon('again')}再来一局</button>
        <button data-act="gallery">${icon('book')}翻看美食图鉴</button>
      </div>
    </div></article>
    <div class="served">
      <h2>今天上桌的菜 <small>共 ${dishes.length} 道</small></h2>
      ${dishes.length ? `<div class="served-list" tabindex="0" aria-label='本局成品'>${menu}</div>`
        : '<p class="empty-result">这局还没答对菜，再来一局试试。</p>'}
    </div>
  </section>`;
}

export function recipePage(recipe, answered = []) {
  if (!recipe) return '<p class="empty-recipe">答对一道菜，就能在这里翻看它的食材和故事。</p>';
  const { clue, note } = dishNote(recipe);
  const thisRound = answered.some(d => d.id === recipe.id);
  return `<article class="leaf">
    <header>${recipe.region} · ${recipe.difficulty}<span>岭南食桌</span></header>
    <h2>${recipe.name}</h2>
    <img class="plate-photo" src="${recipe.image}" alt="${recipe.name}">
    <div class="words"><b>${clue}</b><p>${note}</p></div>
    <div class="used"><span>${thisRound ? '本局选料' : '游戏选料'}</span>
      <div class="recipe-list">${ingredients(recipe)}</div></div>
  </article>`;
}

export function gallery(state, back) {
  const unlocked = RECIPES.filter(d => state.unlocked.has(d.id));
  const last = state.answered.at(-1);
  const selected = unlocked.find(d => d.id === last?.id) || unlocked[0];
  const remaining = RECIPES.length - unlocked.length;
  const legend = remaining ? `还有 ${remaining} 道菜待发现` : '全部解锁';
  const columns = REGIONS.map(({ id }) => {
    const total = RECIPES.filter(d => d.region === id).length;
    const dishes = unlocked.filter(d => d.region === id);
    const cards = dishes.map(d => {
      const { image, clue } = dishNote(d);
      return `<button class="gcard entry" data-act="gcard" data-id="${d.id}" aria-pressed="${selected === d}">
        <img class="doodle" src="${image}" alt="">
        <span>${d.name}<small>${clue}</small></span><b aria-hidden="true">›</b></button>`;
    }).join('');
    return `<section><h3>${id} <small>${dishes.length} / ${total}</small></h3>
      <div>${cards || '<span class="undiscovered">等待第一道菜上桌</span>'}</div></section>`;
  }).join('');
  return `<section class="scene gallery">
    <div class="table-actions">${back}</div>
    <article class="spread">
      <div class="index">
        <header><b class="ribbon journey-ribbon">${icon('book')}</b>岭南游纪<span>历史最高分：${state.highScore}</span></header>
        <h1>美食图鉴 <small class="sub">已解锁 <b>${unlocked.length}</b> / ${RECIPES.length} 道</small></h1>
        <div class="catalogue">${columns}</div>
        <footer><span>${legend}</span><span>${remaining ? '答对后收入图鉴' : '选一道菜，翻看食谱'}</span></footer>
      </div>
      <div class="recipe">
        <div class="detail" aria-live="polite">${recipePage(selected, state.answered)}</div>
        <footer><button data-act="close-gallery">${icon('back')}返回${state.galleryFrom === 'result' ? '结算' : '开场'}</button>
          <button class="primary" data-act="from-gallery-start">${icon('clock')}${state.galleryFrom === 'result' || state.participated || unlocked.length ? '再来一局' : '开席'}</button></footer>
      </div>
    </article>
  </section>`;
}

export function cultureCard(recipe, gain, saved) {
  return `<div class="modal journey-panel" role="dialog" aria-modal="true" aria-label='答对了'>
    <div class="sub">答对了！ +${gain} 分${saved ? '' : ' · 图鉴未能保存'}</div>
    <h2>${recipe.name}</h2>
    <img class="recipe-img" src="${recipe.image}" alt="${recipe.name}">
    <b>${recipe.region} · ${recipe.difficulty}</b>
    <div class="recipe-list">${ingredients(recipe)}</div>
    <p>${recipe.culture}</p>
    <button class="primary" data-act="culture-ok">下一题${icon('next')}</button>
  </div>`;
}
