/* 不访问 DOM 的美食厨房状态机；时间以 performance.now() 同源的毫秒表示。 */
import {
  GAME_DURATION_MS,
  INGREDIENT_MAP,
  createRoundMenu,
  createOrderPlanner,
  makeIngredientOptions,
} from './data.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export class FoodEngine {
  constructor({ now = () => performance.now(), random = Math.random, onDiscovery = null, onResult = null } = {}) {
    this.now = now;
    this.random = random;
    this.onDiscovery = onDiscovery;
    this.onResult = onResult;
    this.phase = 'idle';
    this.menu = createRoundMenu(random);
    this.message = { kind: 'info', text: '看看本局菜单，准备好就开火。' };
    this.revision = 0;
    this._clearStats();
  }

  _clearStats() {
    this.remainingMs = GAME_DURATION_MS;
    this.score = 0;
    this.delivered = 0;
    this.failed = 0;
    this.mistakes = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.orderCount = 0;
    this.current = null;
    this.discovered = new Set();
    this.orderHistory = [];
    this.lastNow = 0;
    this.resultSaved = false;
  }

  start({ menu = null } = {}) {
    if (this.phase === 'running' || this.phase === 'paused') return false;
    if (menu) this.menu = menu;
    else if (this.phase === 'result') this.menu = createRoundMenu(this.random);
    this._clearStats();
    this.planner = this.menu.length === 1 ? () => this.menu[0] : createOrderPlanner(this.menu, this.random);
    this.phase = 'running';
    this.lastNow = this.now();
    this._nextOrder();
    this.revision += 1;
    return true;
  }

  _nextOrder() {
    const recipe = this.planner();
    this.orderCount += 1;
    const complexityBonus = recipe.cookCount === 2 ? 5000 : recipe.cookCount === 3 ? 10000 : 0;
    const maxPatienceMs = Math.max(24000, 40000 - (this.orderCount - 1) * 2000) + complexityBonus;
    this.current = {
      number: this.orderCount,
      recipe,
      options: makeIngredientOptions(recipe, this.random),
      selected: [],
      stage: 'ingredients',
      stepIndex: 0,
      cooking: null,
      maxPatienceMs,
      patienceMs: maxPatienceMs,
      mistakes: 0,
    };
    this.message = { kind: 'info', text: `第 ${this.orderCount} 单：${recipe.name}。先备齐食材。` };
  }

  tick() {
    this._sync();
    return this.phase;
  }

  _sync() {
    if (this.phase !== 'running') return;
    const time = Math.max(this.lastNow, this.now());
    const delta = Math.max(0, time - this.lastNow);
    this.lastNow = time;
    this.remainingMs = Math.max(0, this.remainingMs - delta);
    if (this.current) {
      this.current.patienceMs = Math.max(0, this.current.patienceMs - delta);
      if (this.current.cooking) this.current.cooking.elapsedMs += delta;
    }

    if (this.current?.cooking) {
      const { elapsedMs, durationMs, graceMs } = this.current.cooking;
      if (elapsedMs > durationMs + graceMs) this._failOrder('burn');
    }
    if (this.current && this.current.patienceMs <= 0 && this.remainingMs > 0) this._failOrder('timeout');
    if (this.remainingMs <= 0) this._finish();
  }

  selectIngredient(id) {
    this._sync();
    if (this.phase !== 'running' || !this.current) return { ok: false, text: '本局已经结束。' };
    const order = this.current;
    const name = INGREDIENT_MAP[id]?.name || '这份食材';
    if (!order.options.includes(id)) return this._softMessage(`本单食材架没有${name}。`);
    if (order.selected.includes(id)) return this._softMessage(`${name}已经选好了，不重复计算。`);
    if (order.stage !== 'ingredients') return this._softMessage('备料已经完成，按操作台的步骤继续。');
    if (!order.recipe.ingredients.includes(id)) return this._mistake(`这道菜不需要${name}，换一份试试。`, 3000);

    order.selected.push(id);
    if (order.selected.length === order.recipe.ingredients.length) {
      order.stage = 'steps';
      this.message = { kind: 'good', text: `备料完成！下一步：${order.recipe.steps[0].label}。` };
    } else {
      const left = order.recipe.ingredients.length - order.selected.length;
      this.message = { kind: 'good', text: `${name}已备好，还差 ${left} 份食材。` };
    }
    this.revision += 1;
    return { ok: true, text: this.message.text };
  }

  act() {
    this._sync();
    if (this.phase !== 'running' || !this.current) return { ok: false, text: '本局已经结束。' };
    const order = this.current;
    if (order.stage === 'ingredients') return this._mistake('还没备齐食材，先点食材架上的原料。', 2000);
    if (order.stage === 'ready') return this._softMessage('已经装盘，点击“交给客人”或用成品拖给顾客。');

    const step = order.recipe.steps[order.stepIndex];
    if (!step) return this._softMessage('菜品已经完成，可以交付。');
    if (step.type === 'cook') {
      if (!order.cooking) {
        order.cooking = {
          elapsedMs: 0,
          durationMs: step.seconds * 1000,
          graceMs: step.grace * 1000,
        };
        this.message = { kind: 'info', text: `${step.method}开始，${step.seconds.toFixed(1)} 秒成熟；成熟后点击出锅。` };
        this.revision += 1;
        return { ok: true, text: this.message.text, started: true };
      }
      if (order.cooking.elapsedMs < order.cooking.durationMs) {
        const left = ((order.cooking.durationMs - order.cooking.elapsedMs) / 1000).toFixed(1);
        return this._softMessage(`还没熟，再等约 ${left} 秒；过宽限时间就会烧焦。`);
      }
    }

    order.cooking = null;
    order.stepIndex += 1;
    if (order.stepIndex >= order.recipe.steps.length) {
      order.stage = 'ready';
      this.message = { kind: 'good', text: `${order.recipe.name}完成！趁热交给客人。` };
    } else {
      const next = order.recipe.steps[order.stepIndex];
      this.message = { kind: 'good', text: `${step.label}完成。下一步：${next.label}。` };
    }
    this.revision += 1;
    return { ok: true, text: this.message.text, completedStep: step.id };
  }

  deliver() {
    this._sync();
    if (this.phase !== 'running' || !this.current) return { ok: false, text: '本局已经结束。' };
    const order = this.current;
    if (order.stage !== 'ready') return this._mistake('还没完成装盘，不能交给客人。', 2000);

    const recipe = order.recipe;
    const base = recipe.cookCount === 1 ? 100 : recipe.cookCount === 2 ? 120 : 140;
    const speed = Math.round(40 * clamp(order.patienceMs / order.maxPatienceMs, 0, 1));
    const comboBonus = Math.min(30, this.combo * 10);
    const gained = base + speed + comboBonus;
    this.score += gained;
    this.delivered += 1;
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.discovered.add(recipe.id);
    this.orderHistory.push({ number: order.number, recipeId: recipe.id, outcome: 'delivered', gained });
    if (this.onDiscovery) this.onDiscovery(recipe);

    if (this.remainingMs > 0) this._nextOrder();
    this.message = { kind: 'good', text: `交付成功！基础 ${base}＋速度 ${speed}＋连击 ${comboBonus}，本单 ${gained} 分。第 ${this.orderCount} 单继续。` };
    this.revision += 1;
    return { ok: true, gained, base, speed, comboBonus, text: this.message.text };
  }

  pause() {
    this._sync();
    if (this.phase !== 'running') return false;
    this.phase = 'paused';
    this.message = { kind: 'info', text: '已暂停：全局、顾客耐心和锅具计时都已冻结。' };
    this.revision += 1;
    return true;
  }

  resume() {
    if (this.phase !== 'paused') return false;
    this.phase = 'running';
    this.lastNow = this.now();
    this.message = { kind: 'info', text: this.current?.cooking ? '继续烹饪，注意出锅时间。' : '继续接单，按当前步骤操作。' };
    this.revision += 1;
    return true;
  }

  finish() {
    this._sync();
    if (this.phase === 'result') return false;
    if (this.phase !== 'running' && this.phase !== 'paused') return false;
    this._finish();
    return true;
  }

  _finish() {
    if (this.phase === 'result') return;
    this.phase = 'result';
    this.remainingMs = 0;
    this.revision += 1;
    if (!this.resultSaved) {
      this.resultSaved = true;
      if (this.onResult) this.onResult(this.getResult());
    }
  }

  _failOrder(reason) {
    if (!this.current) return;
    const order = this.current;
    const text = reason === 'burn' ? `${order.recipe.name}烧焦了，本单失败；下一单注意成熟后及时出锅。` : `客人等太久了，${order.recipe.name}本单失败；继续挑战下一单。`;
    this.orderHistory.push({ number: order.number, recipeId: order.recipe.id, outcome: reason });
    this.failed += 1;
    this.combo = 0;
    if (this.remainingMs > 0) this._nextOrder();
    this.message = { kind: 'bad', text };
    this.revision += 1;
  }

  _mistake(text, penaltyMs) {
    const order = this.current;
    this.mistakes += 1;
    if (order) {
      order.mistakes += 1;
      order.patienceMs = Math.max(0, order.patienceMs - penaltyMs);
    }
    this.message = { kind: 'bad', text: `${text} 耐心 -${Math.round(penaltyMs / 1000)} 秒。` };
    if (order && order.patienceMs <= 0) this._failOrder('timeout');
    this.revision += 1;
    return { ok: false, text: this.message.text, mistake: true };
  }

  _softMessage(text) {
    this.message = { kind: 'info', text };
    this.revision += 1;
    return { ok: false, text };
  }

  getResult() {
    return {
      score: this.score,
      delivered: this.delivered,
      failed: this.failed,
      mistakes: this.mistakes,
      bestCombo: this.bestCombo,
      menuCount: this.menu.length,
      discovered: [...this.discovered],
      orders: this.orderCount,
    };
  }
}
