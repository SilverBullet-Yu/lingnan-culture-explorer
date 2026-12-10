/* 岭南美食合成猜菜 · 游戏主逻辑。
 * 状态契约（务必与 UI 文案保持一致，参考经验 100021562）：
 *  - 答对：combo += 1（再算倍率），score += round(100 * mult)，time 上限 60s，立即下一题
 *  - 答错：score = max(0, score-30)，combo = 0，不扣倒计时，食材归还，不泄露配方
 *  - 每轮手牌 = 目标菜的全部食材 + 干扰项凑满 7 张（保证可解，参考经验 100028003）
 *  - 目标提示只显示去地区前缀的菜名，不泄露灶台（参考经验 100021562 文案一致性）
 */
import './style.css';
import {
  RECIPES, RECIPE_MAP, INGREDIENT_POOL, REGIONS,
  comboKey, displayNameOf, difficultyForCorrectCount, comboMultiplier,
} from '../data/recipes.js';

const INGREDIENT_EMOJI = {
  '米': '🍚', '面粉': '🌾', '猪肉': '🥩', '海鱼': '🐟', '虾': '🦐',
  '豆腐': '🧈', '青菜': '🥬', '腌菜': '🥒', '茄子': '🍆',
  '蒜末': '🧄', '玉米': '🌽', '笋干': '🎋',
  '牛肉': '🐄', '鸡蛋': '🥚', '腌汁酱料': '🥫', '蜜汁腌料': '🍯', '艾叶': '🌿', '萝卜干': '🥕',
};
const LS_HIGH = 'lingnan-food-quiz-highscore';
const LS_UNLOCKED = 'lingnan-food-quiz-unlocked';

const regionColor = Object.fromEntries(REGIONS.map(r => [r.id, r.color]));

/* ---------- 持久化 ----------
   存储被禁用（隐私模式、站点数据受限）时退回内存：读写都不抛异常，游戏照常可玩。 */
let memoryHigh = 0;
let memoryUnlocked = new Set();
function storage() { try { return globalThis.localStorage; } catch { return null; } }
function loadHigh() {
  const store = storage();
  if (!store) return memoryHigh;
  try { return parseInt(store.getItem(LS_HIGH) || '0', 10) || 0; } catch { return memoryHigh; }
}
function saveHigh(v) {
  memoryHigh = v;
  const store = storage();
  if (!store) return false;
  try { store.setItem(LS_HIGH, String(v)); return true; } catch { return false; }
}
function loadUnlocked() {
  const store = storage();
  if (!store) return new Set(memoryUnlocked);
  try { return new Set(JSON.parse(store.getItem(LS_UNLOCKED) || '[]')); } catch { return new Set(memoryUnlocked); }
}
function saveUnlocked(set) {
  memoryUnlocked = new Set(set);
  const store = storage();
  if (!store) return false;
  try { store.setItem(LS_UNLOCKED, JSON.stringify([...set])); return true; } catch { return false; }
}

/* ---------- 状态 ---------- */
const state = {
  phase: 'idle',            // idle | playing | result | gallery
  score: 0,
  combo: 0,
  bestCombo: 0,
  correctCount: 0,          // 本局累计答对（驱动难度池）
  timeLeft: 60_000,
  target: null,             // 目标菜谱对象
  lastTargetId: null,       // 避免连续重复
  hand: [],                 // 7 张食材卡片（字符串）
  slots: [],                // 合成槽（长度随目标菜所需食材数变化）
  selectedStove: null,      // region id
  answered: [],             // 本局答对的菜谱
  unlocked: loadUnlocked(),
  highScore: loadHigh(),
  newRecord: false,         // 本局结算是否真的刷新了历史最高
  timer: null,
  lastTick: 0,
};

/* ---------- 抽题 & 发牌 ---------- */
function pickTarget() {
  const diff = difficultyForCorrectCount(state.correctCount);
  const byDiff = RECIPES.filter(r => r.difficulty === diff && r.id !== state.lastTargetId);
  // 优先出图鉴里还没点亮的菜：先在本难度里找未解锁的，找不到再放宽到全局未解锁
  const lockedByDiff = byDiff.filter(r => !state.unlocked.has(r.id));
  const lockedAny = RECIPES.filter(r => !state.unlocked.has(r.id) && r.id !== state.lastTargetId);
  let pool;
  if (lockedByDiff.length) pool = lockedByDiff;
  else if (lockedAny.length) pool = lockedAny;
  else if (byDiff.length) pool = byDiff;
  else pool = RECIPES.filter(r => r.id !== state.lastTargetId);
  if (!pool.length) pool = [...RECIPES];
  const target = pool[Math.floor(Math.random() * pool.length)];
  state.target = target;
  state.lastTargetId = target.id;
  // 手牌：目标的 3 种食材 + 从食材池里挑 4 个不重复、且不属于目标组合的干扰项
  // 手牌：目标的全部食材 + 从食材池里挑不重复、且不属于目标组合的干扰项，凑满 7 张
  const targetSet = new Set(target.ingredients);
  const distractors = INGREDIENT_POOL.filter(i => !targetSet.has(i));
  shuffle(distractors);
  const need = Math.max(0, 7 - target.ingredients.length);
  const hand = [...target.ingredients, ...distractors.slice(0, need)];
  shuffle(hand);
  state.hand = hand;
  // 合成槽数量 = 目标菜所需食材数（2 / 3 / 4）
  state.slots = Array(target.ingredients.length).fill(null);
  state.selectedStove = null;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/* ---------- 判定 ---------- */
function judge() {
  const needCount = state.target.ingredients.length;
  if (state.slots.some(s => s === null)) { toast(`请放入 ${needCount} 份食材`, 'bad'); return; }
  if (!state.selectedStove) { toast('请选择一个灶台', 'bad'); return; }
  const chosenCombo = comboKey(state.slots);
  const isCorrect =
    chosenCombo === comboKey(state.target.ingredients) &&
    state.selectedStove === state.target.region;
  if (isCorrect) onCorrect();
  else onWrong(explainWrong(state.target.ingredients, state.slots, state.selectedStove, state.target.region));
}

/* 答错分层诊断，绝不泄露完整配方：
 *   - 食材全对、只差灶台 → "食材放对了！灶台选错了，这道菜其实属于 ___ 风味"
 *   - 灶台对、食材部分对 → "灶台对的，多放了 x / 漏掉了 y"
 *   - 灶台对、食材全错 → "灶台没问题，这道菜的食材里并没有你选的这些"
 *   - 两者都错 → 温和兜底
 */
function explainWrong(targetIng, chosenIng, chosenStove, targetStove) {
  const tSet = new Set(targetIng), cSet = new Set(chosenIng);
  const extra = [...chosenIng].filter(i => !tSet.has(i));      // 玩家多放的
  const missing = [...targetIng].filter(i => !cSet.has(i));    // 玩家漏掉的
  const stoveRight = chosenStove === targetStove;
  const ingredientsAllRight = extra.length === 0 && missing.length === 0;
  if (ingredientsAllRight) {
    return { level: 'stove', text: `食材放对了！灶台选错了，这道菜实际属于 ${targetStove} 风味` };
  }
  if (stoveRight) {
    if (extra.length) {
      return { level: 'ingredient', text: `灶台选对了，但不需要 ${extra.join('、')}` };
    }
    // 灶台对但食材没多放，说明灶台其实也不对（配方差太远），走下一条兜底
  }
  // 灶台错（或全错）：只说"这道菜里没有玩家选的这些食材"，绝不泄露正确配方
  return { level: 'both', text: `这道菜里没有 ${chosenIng.join('、')}，换食材或换灶台再试试` };
}

function onWrong(diag) {
  state.score = Math.max(0, state.score - 30);
  state.combo = 0;
  state.slots.forEach((s, i) => { if (s !== null) { state.hand.push(s); state.slots[i] = null; } });
  state.selectedStove = null;
  render();
  toast(diag.text, 'bad', 3200);
}

function onCorrect() {
  state.combo += 1;
  if (state.combo > state.bestCombo) state.bestCombo = state.combo;
  const gain = Math.round(100 * comboMultiplier(state.combo));
  state.score += gain;
  state.correctCount += 1;
  state.timeLeft = Math.min(state.timeLeft + 8_000, 60_000);
  const recipe = state.target;
  state.unlocked.add(recipe.id); saveUnlocked(state.unlocked);
  state.answered.push(recipe);
  render();
  showCultureCard(recipe, gain); // 关闭后自动进入下一题
}

/* ---------- 倒计时 ----------
   rAF 在后台标签页不执行，回到前台时首帧的 now 会直接跳到当前时刻；
   因此切后台必须停表并在恢复时重置起点，否则离线时长会被一次性扣进倒计时。 */
function startTimer() {
  stopTimer();
  state.lastTick = performance.now();
  state.timer = requestAnimationFrame(function loop(now) {
    const dt = now - state.lastTick;
    state.lastTick = now;
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      finish();
      return;
    }
    updateHud();
    state.timer = requestAnimationFrame(loop);
  });
}
function stopTimer() { if (state.timer) { cancelAnimationFrame(state.timer); state.timer = null; } }
/* 挂起 / 恢复：文化卡与后台标签页共用这一对入口，恢复时由 startTimer 重置 lastTick */
function suspendTimer() {
  stopTimer();
}
function resumeTimer() {
  if (state.phase !== 'playing' || document.hidden) return;
  startTimer();
}

/* ---------- 流程 ---------- */
function startGame() {
  state.phase = 'playing';
  state.score = 0; state.combo = 0; state.bestCombo = 0; state.correctCount = 0;
  state.timeLeft = 60_000; state.answered = []; state.lastTargetId = null;
  state.newRecord = false;
  pickTarget();
  render();
  startTimer();
}

function finish() {
  stopTimer();
  state.phase = 'result';
  /* 先判纪录再改写 bestScore，否则打平历史最高也会被判成新纪录 */
  state.newRecord = state.score > state.highScore;
  if (state.newRecord) { state.highScore = state.score; saveHigh(state.score); }
  render();
}

/* ---------- 渲染 ---------- */
const app = () => document.getElementById('app');

function render() {
  const root = app();
  if (state.phase === 'idle') return root.innerHTML = renderStart();
  if (state.phase === 'gallery') return root.innerHTML = renderGallery();
  if (state.phase === 'result') return root.innerHTML = renderResult();
  root.innerHTML = renderGame();
  updateHud();
}

function renderStart() {
  return `
  <div class="start">
    <div class="topbar-back"><a class="back-map" href="./#route" target="_top">← 返回文化路线</a></div>
    <h1>岭南美食合成猜菜</h1>
    <p>看目标菜名，从食材背包里挑够这道菜所需的食材放进合成槽，再选对灶台，合成出地道岭南味！</p>

    <div class="tut">
      <div class="tut-title">🎬 玩法演示</div>
      <div class="tut-stage">
        <div class="tut-bag">
          <span class="tut-chip c1">🍚<i>米</i></span>
          <span class="tut-chip c2">🦐<i>虾</i></span>
          <span class="tut-chip c3">🥬<i>青菜</i></span>
        </div>
        <div class="tut-slots">
          <span class="tut-slot s1"></span>
          <span class="tut-slot s2"></span>
          <span class="tut-slot s3"></span>
        </div>
        <div class="tut-stoves">
          <span class="tut-stove">潮汕灶台</span>
          <span class="tut-stove on">广府灶台</span>
          <span class="tut-stove">客家灶台</span>
        </div>
        <div class="tut-submit">合 成 提 交</div>
        <div class="tut-ok">✅ 答对 +100</div>
      </div>
      <div class="tut-steps">
        <span>① 选够所需食材</span><span>② 放进合成槽</span><span>③ 选对灶台</span><span>④ 点击合成</span>
      </div>
    </div>

    <div class="rules">
      ⏱ 开局 60 秒，答对 +8 秒，上限 60 秒<br>
      🏆 答对 100 分，连击倍率 ×1.2 / ×1.5 / ×2<br>
      ❌ 答错 −30 分，连击清零，不扣时间<br>
      🥢 手牌一定包含目标菜所需食材，放心尝试<br>
      📖 答对会弹文化小卡，并永久解锁进全局图鉴
    </div>
    <button class="btn-primary big" id="btn-start">开始游戏</button>
    <div style="margin-top:14px"><button class="btn-ghost" id="btn-gallery-start">打开全局图鉴</button></div>
  </div>`;
}

function renderGame() {
  const t = state.target;
  const stoveBtns = REGIONS.map(r => `
    <button class="stove ${state.selectedStove === r.id ? 'selected' : ''}" data-region="${r.id}" data-act="stove">
      <span class="stove-name">${r.label}</span>
      <span class="stove-fx">${r.effect}</span>
    </button>`).join('');
  const slotsHtml = state.slots.map((s, i) => `
    <div class="slot ${s ? 'filled' : ''}" data-slot="${i}" data-act="slot">
      ${s ? `<div class="ing-chip"><div class="emoji">${INGREDIENT_EMOJI[s]}</div>${s}</div>` : ''}
      <span class="slot-label">${s ? '点击撤回' : `食材${i + 1}`}</span>
    </div>`).join('');
  const handHtml = state.hand.map((ing, i) => `
    <div class="ing-card" data-hand="${i}" data-act="hand">
      <div class="emoji">${INGREDIENT_EMOJI[ing]}</div>
      <div class="label">${ing}</div>
    </div>`).join('');
  return `
  <div class="hud">
    <div class="title">岭南美食合成<small>答对越多，解锁越多</small></div>
    <div class="stats">
      <div class="stat time" id="stat-time"><b>${fmtTime(state.timeLeft)}</b><span>倒计时</span></div>
      <div class="stat"><b>${state.score}</b><span>分数</span></div>
      <div class="stat combo"><b>×${state.combo}</b><span>连击</span></div>
      <div class="stat"><b>${state.correctCount}</b><span>答对</span></div>
      <button class="exit-btn" data-act="exit">退出</button>
    </div>
  </div>
  <div class="target">
    <img class="target-img" src="${t.image}" alt="${displayNameOf(t)}" loading="lazy" onerror="this.style.display='none'">
    <div class="target-text">
      <div class="dish-name">${displayNameOf(t)}</div>
      <div class="hint">目标菜的灶台不直接给出，从背包挑够这道菜所需的食材放进合成槽，再选一个灶台合成。难度随答对题数提升，注意区分不同灶台的相似搭配。</div>
    </div>
    <div class="round">第 ${state.correctCount + 1} 题<br>难度：${t.difficulty}</div>
  </div>
  <div class="cook-area">
    <div class="slots">${slotsHtml}</div>
    <div class="stoves">${stoveBtns}</div>
    <div class="submit-row"><button class="submit-btn" data-act="submit">合 成 提 交</button></div>
  </div>
  <div class="bag-wrap">
    <h3>🍽 食材背包（点按或拖入合成槽）</h3>
    <div class="bag">${handHtml}</div>
  </div>`;
}

function renderResult() {
  const isNew = state.newRecord;
  /* 同一道菜可能在难度池里被重复抽到：结算按菜品去重，避免把复答算成两道 */
  const answered = [...new Map(state.answered.map(r => [r.id, r])).values()];
  const answeredHtml = answered.length
    ? answered.map(r => `
      <div class="answered-item">
        <span class="rt">${r.region}</span><b>${r.name}</b><br>
        <span style="color:var(--muted)">${r.culture}</span>
      </div>`).join('')
    : '<div style="text-align:center;color:var(--muted);padding:10px">这局还没答对菜，再来一局试试～</div>';
  return `
  <div class="modal-mask"><div class="modal result-big">
    <h2>${isNew ? '🎉 新纪录！' : '本局结算'}</h2>
    <div class="score">${state.score}<small> 分</small></div>
    <div class="result-stats">
      <span>最高连击 ×${state.bestCombo}</span>
      <span>答对 ${answered.length} 道</span>
      <span>历史最高 ${state.highScore}</span>
    </div>
    <div class="answered-list">${answeredHtml}</div>
    <div class="row">
      <button class="btn-primary" data-act="restart">再来一局</button>
      <button class="btn-ghost" data-act="gallery">打开全局图鉴</button>
      <a class="btn-ghost" href="./#route" target="_top">返回文化路线</a>
    </div>
  </div></div>`;
}

function renderGallery() {
  const all = [...state.unlocked];
  const cols = REGIONS.map(r => {
    const dishes = RECIPES.filter(x => x.region === r.id);
    const cards = dishes.map(d => {
      const locked = !state.unlocked.has(d.id);
      if (locked) {
        return `<div class="gcard locked" data-id="${d.id}" data-act="gcard">
          <div class="gcard-img locked-img">🔒 未解锁</div>
          <b>？？？</b>
          <span style="color:var(--muted);font-size:11px">未解锁</span>
        </div>`;
      }
      return `<div class="gcard" data-id="${d.id}" data-act="gcard">
        <img class="gcard-img" src="${d.image}" alt="${d.name}" loading="lazy" onerror="this.style.background='#f0e6d2';this.height='72px'">
        <b>${d.name}</b>
        <span style="color:var(--muted);font-size:11px">${d.difficulty}</span>
      </div>`;
    }).join('');
    return `<div class="col" data-region="${r.id}"><h3>${r.label}</h3>${cards}</div>`;
  }).join('');
  return `
  <div class="modal-mask"><div class="modal gallery">
    <div class="topbar-back"><a class="back-map" href="./#route" target="_top">← 返回文化路线</a></div>
    <h2>📖 岭南美食图鉴</h2>
    <div class="sub">已解锁 ${all.length} / ${RECIPES.length} 道 · 点击卡片回看原料与文化介绍</div>
    <div class="count">历史最高分：${state.highScore}</div>
    <div class="cols">${cols}</div>
    <div class="row">
      <button class="btn-primary" data-act="from-gallery-start">开始游戏</button>
      <button class="btn-ghost" data-act="close-gallery">返回</button>
    </div>
  </div></div>`;
}

/* ---------- 交互绑定（仅在初始化时绑定一次，避免每次 render 叠加监听器导致一次点击多次触发） ---------- */
/* 拖拽放入后会补发一次合成 click：只吞掉「同一次拖拽的源卡片」在极短窗口内的那次点击，
   其余点击照常处理，避免把用户紧接着点的“合成提交”也吞掉。 */
let suppressClickTarget = null;
let suppressClickUntil = 0;
function initInteractions() {
  document.addEventListener('click', (e) => {
    const swallow = suppressClickTarget
      && performance.now() < suppressClickUntil
      && (e.target === suppressClickTarget || suppressClickTarget.contains(e.target));
    suppressClickTarget = null;
    if (swallow) return;
    if (e.target.id === 'btn-start') { startGame(); return; }
    if (e.target.id === 'btn-gallery-start') { state.phase = 'gallery'; render(); return; }
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'submit') return judge();
    if (act === 'stove') { state.selectedStove = el.dataset.region; render(); return; }
    if (act === 'restart') return startGame();
    if (act === 'exit') {
      if (!confirm('确定退出本局？本局进度将不保留。')) return;
      stopTimer();
      state.phase = 'idle';
      state.score = 0; state.combo = 0; state.bestCombo = 0; state.correctCount = 0;
      state.answered = []; state.slots = []; state.hand = []; state.selectedStove = null;
      render();
      return;
    }
    if (act === 'gallery') { state.phase = 'gallery'; render(); return; }
    if (act === 'from-gallery-start') return startGame();
    if (act === 'close-gallery') { state.phase = (state.score > 0 || state.answered.length) ? 'result' : 'idle'; render(); return; }
    if (act === 'gcard') {
      const d = RECIPE_MAP[el.dataset.id];
      if (d && state.unlocked.has(d.id)) showCultureCard(d, null);
      return;
    }
    if (act === 'hand') { placeFromHand(parseInt(el.dataset.hand, 10)); return; }
    if (act === 'slot') { returnToHand(parseInt(el.dataset.slot, 10)); return; }
  });
  bindDrag();
  /* 切到后台停表，回到前台恢复；文化卡打开期间由卡片自己挂起，这里不抢 */
  document.addEventListener('visibilitychange', () => {
    if (state.phase !== 'playing') return;
    if (document.hidden) suspendTimer();
    else if (!document.querySelector('.modal-mask')) resumeTimer();
  });
}

function placeFromHand(handIdx) {
  const empty = state.slots.indexOf(null);
  if (empty === -1) { toast('合成槽已满，先撤回一个', 'bad'); return; }
  state.slots[empty] = state.hand[handIdx];
  state.hand.splice(handIdx, 1);
  render();
}
function returnToHand(slotIdx) {
  if (state.slots[slotIdx] === null) return;
  state.hand.push(state.slots[slotIdx]);
  state.slots[slotIdx] = null;
  render();
}

/* 指针拖拽：把手牌卡片拖到槽里（同时保留点按回退）。
   手势被打断（pointercancel）时与正常松手一样清理 ghost 与监听器，避免残留与监听器叠加。 */
function bindDrag() {
  const root = app();
  let ghost = null, dragHandIdx = null, dragCard = null, startX = 0, startY = 0, moved = false;
  const onDown = (e) => {
    const card = e.target.closest('[data-hand]');
    if (!card) return;
    dragHandIdx = parseInt(card.dataset.hand, 10);
    dragCard = card;
    const pt = e.touches ? e.touches[0] : e;
    startX = pt.clientX; startY = pt.clientY; moved = false;
    ghost = card.cloneNode(true);
    ghost.classList.add('ghost');
    ghost.style.width = card.offsetWidth + 'px';
    document.body.appendChild(ghost);
    moveGhost(pt);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp, { once: true });
    document.addEventListener('pointercancel', onCancel, { once: true });
  };
  const onMove = (e) => {
    if (!ghost) return;
    const pt = e.touches ? e.touches[0] : e;
    if (Math.abs(pt.clientX - startX) > 6 || Math.abs(pt.clientY - startY) > 6) moved = true;
    moveGhost(pt);
    highlightSlot(pt);
  };
  const cleanupDrag = () => {
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointercancel', onCancel);
    if (ghost) { ghost.remove(); ghost = null; }
    clearSlotHighlight();
    dragHandIdx = null;
    dragCard = null;
  };
  const onUp = (e) => {
    const pt = e.changedTouches ? e.changedTouches[0] : e;
    const slotEl = slotAtPoint(pt.clientX, pt.clientY);
    const handIdx = dragHandIdx;
    const card = dragCard;
    const place = moved && handIdx !== null && slotEl !== null && state.slots[slotEl] === null;
    cleanupDrag();
    if (place) {
      state.slots[slotEl] = state.hand[handIdx];
      state.hand.splice(handIdx, 1);
      suppressClickTarget = card; // 只抑制这次拖拽源卡片补发的 click
      suppressClickUntil = performance.now() + 300;
      render();
    }
  };
  const onCancel = () => cleanupDrag();
  const moveGhost = (pt) => { if (ghost) { ghost.style.left = pt.clientX + 'px'; ghost.style.top = pt.clientY + 'px'; } };
  root.addEventListener('pointerdown', onDown);
}

function slotAtPoint(x, y) {
  const el = document.elementFromPoint(x, y);
  const slot = el && el.closest('[data-slot]');
  return slot ? parseInt(slot.dataset.slot, 10) : null;
}
function highlightSlot(pt) {
  clearSlotHighlight();
  const i = slotAtPoint(pt.clientX, pt.clientY);
  if (i !== null) {
    const el = document.querySelector(`[data-slot="${i}"]`);
    if (el && state.slots[i] === null) el.classList.add('over');
  }
}
function clearSlotHighlight() {
  document.querySelectorAll('.slot.over').forEach(e => e.classList.remove('over'));
}

/* ---------- 文化卡弹层 ---------- */
function showCultureCard(recipe, gain) {
  const region = REGIONS.find(r => r.id === recipe.region);
  const isFromGame = gain !== null;
  const mask = document.createElement('div');
  mask.className = 'modal-mask';
  mask.innerHTML = `
    <div class="modal">
      <div class="sub" style="margin:0">${isFromGame ? '✅ 答对了！' : '📖 文化介绍'} ${gain ? `+${gain} 分` : ''}</div>
      <h2>${recipe.name}</h2>
      <img class="recipe-img" src="${recipe.image}" alt="${recipe.name}" onerror="this.style.display='none'">
      <span class="region-tag" style="background:${regionColor[recipe.region]}">${recipe.region} · ${recipe.difficulty}</span>
      <div class="recipe-ing">
        <span class="ri-label">所需原料</span>
        ${recipe.ingredients.map(i => `<i class="ri-chip">${INGREDIENT_EMOJI[i] || ''} ${i}</i>`).join('')}
      </div>
      <div class="culture" style="margin-top:14px">${recipe.culture}</div>
      <div class="row">
        <button class="btn-primary" data-act="culture-ok">${isFromGame ? '下一题' : '关闭'}</button>
      </div>
    </div>`;
  document.body.appendChild(mask);
  mask.addEventListener('click', (e) => {
    if (e.target.dataset.act === 'culture-ok' || e.target === mask) {
      mask.remove();
      if (isFromGame) { pickTarget(); render(); resumeTimer(); }
    }
  });
  // 答对时挂起倒计时，避免看卡片时掉时间；关闭卡片后由 resumeTimer 重置计时起点
  if (isFromGame) suspendTimer();
}

/* ---------- HUD / 工具 ---------- */
function updateHud() {
  const t = document.getElementById('stat-time');
  if (t) {
    t.querySelector('b').textContent = fmtTime(state.timeLeft);
    t.classList.toggle('low', state.timeLeft <= 10_000);
  }
}
function fmtTime(ms) { return Math.ceil(ms / 1000) + 's'; }

let toastTimer = null;
function toast(msg, kind, durationMs = 1800) {
  let el = document.querySelector('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
  el.textContent = msg;
  el.className = 'toast show ' + (kind || '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), durationMs);
}

/* ---------- 启动 ---------- */
document.addEventListener('DOMContentLoaded', () => {
  initInteractions();
  render();
});
