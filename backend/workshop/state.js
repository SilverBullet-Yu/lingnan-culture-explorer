/* 墩头蓝织染工坊：单件作品的状态机（织布 → 浸染 → 晾晒 → 纹样 → 完成）。
   行为与源仓库 workshop.py 逐条对齐：同一套染料曲线、同批布匹规则、同一套纹样校验；
   这里只做纯计算，不碰 DOM、不碰存储，便于单测与服务端复用。 */
import { randomBytes } from 'node:crypto';

export const BLUE_STEPS = ['#768fb2', '#42638c', '#263f68'];
/* 老记录只有 dips，没有 dyeDepth；这是它们当时的对应深度 */
const LEGACY_DEPTHS = [0, 0.38, 0.68, 1];

export const MOTIFS = new Set([
  'square', 'circle', 'star', 'rounded-square', 'plus', 'triangle',
  'clover', 'daisy', 'crescent', 'heart', 'drop', 'diamond',
  'stellar-rings', 'petal-rosette', 'feather-rays', 'firework', 'leaf-bloom', 'ice-flowers',
]);

/* 前端读到的全部可调参数；改动会同时影响画面与判定 */
export const SETUP = {
  undyedColor: '#eee1c9',
  outOfVatColor: '#718854',
  soakMs: 850,
  oxidationMs: 3000,
  maxDips: BLUE_STEPS.length,
  maxBatchCount: 8,
  rowCount: 12,
  motifLimit: 40,
  dyeCurve: {
    maxSoakMs: 5500,
    halfDepthMs: 2100,
    gainLimit: 0.82,
    palette: [
      [0, '#eee1c9'],
      [0.18, '#b5c7da'],
      [LEGACY_DEPTHS[1], BLUE_STEPS[0]],
      [LEGACY_DEPTHS[2], BLUE_STEPS[1]],
      [LEGACY_DEPTHS[3], BLUE_STEPS[2]],
    ],
  },
};

/* 作品状态与请求 revision 对不上：把当前快照一起带回，前端可直接纠正 */
export class StateConflict extends Error {
  constructor(message, snapshot) {
    super(message);
    this.name = 'StateConflict';
    this.snapshot = snapshot;
  }
}

/* 请求字段不合法：对外统一回 400，不回显内部结构 */
export class InvalidRequest extends Error {
  constructor(message) {
    super(message);
    this.name = 'InvalidRequest';
  }
}

const roundTo = (value, digits) => {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

export function undyedBatch() {
  return {
    dips: 0,
    dyeDepth: 0,
    dyeSamples: [],
    dipStartedAt: 0,
    liftAfter: 0,
    gestureDip: false,
    oxidationUntil: 0,
    hung: false,
  };
}

export function newCloth(revision = 0) {
  return {
    revision,
    clothId: randomBytes(6).toString('hex'),
    rows: [],
    batchCount: 1,
    motifs: [],
    ...undyedBatch(),
  };
}

export function nowMs() {
  return Date.now();
}

/* 老记录补字段：只填缺失项，不改变它已经染出来的蓝 */
export function restoreDye(state) {
  if (!('dyeDepth' in state)) state.dyeDepth = LEGACY_DEPTHS[state.dips];
  if (!('dyeSamples' in state)) state.dyeSamples = [];
  if (!('dipStartedAt' in state)) state.dipStartedAt = state.liftAfter ? state.liftAfter - SETUP.soakMs : 0;
  if (!('gestureDip' in state)) state.gestureDip = false;
  if (!('batchCount' in state)) state.batchCount = 1;
}

/* 浸染加深：收益随浸泡时长递减，并封顶 */
export function dyeDepth(previousDepth, soakMs) {
  const curve = SETUP.dyeCurve;
  const duration = Math.min(curve.maxSoakMs, Math.max(0, soakMs));
  const gain = curve.gainLimit * duration / (duration + curve.halfDepthMs);
  return roundTo(previousDepth + (1 - previousDepth) * gain, 6);
}

/* 深度到布色的插值；超出末尾时取最深的蓝 */
export function dyeColor(depth) {
  const palette = SETUP.dyeCurve.palette;
  for (let index = 0; index < palette.length - 1; index += 1) {
    const [start, first] = palette[index];
    const [end, second] = palette[index + 1];
    if (depth <= end) {
      const ratio = (depth - start) / (end - start);
      const channels = [1, 3, 5].map((offset) => {
        const from = parseInt(first.slice(offset, offset + 2), 16);
        const to = parseInt(second.slice(offset, offset + 2), 16);
        return Math.round(from + (to - from) * ratio).toString(16).padStart(2, '0');
      });
      return '#' + channels.join('');
    }
  }
  return palette[palette.length - 1][1];
}

/* 对外快照：补齐老字段、丢掉内部草稿、附上服务端设置与当前布色 */
export function snapshot(state, now) {
  restoreDye(state);
  delete state.patternSample;
  return {
    ...state,
    motifs: state.motifs || [],
    serverTime: now,
    settings: SETUP,
    color: dyeColor(state.dyeDepth),
  };
}

/* 纹样图层校验：身份、图形、锁定状态与几何范围全部先验，失败则整批不落地 */
export function validateLayout(layout) {
  if (!Array.isArray(layout) || layout.length > SETUP.motifLimit) {
    throw new InvalidRequest('Invalid motif count');
  }
  const seen = new Set();
  const normalized = [];
  for (const layer of layout) {
    if (!layer || typeof layer !== 'object' || Array.isArray(layer)) {
      throw new InvalidRequest('Invalid motif layer');
    }
    const { id, motif } = layer;
    if (typeof id !== 'string' || !/^[0-9a-z-]{1,36}$/.test(id) || seen.has(id)
      || typeof motif !== 'string' || !MOTIFS.has(motif)) {
      throw new InvalidRequest('Invalid motif identity');
    }
    const clean = { id, motif };
    const locked = layer.locked ?? false;
    if (typeof locked !== 'boolean') throw new InvalidRequest('Invalid motif lock');
    if (locked) clean.locked = true;
    for (const [key, minimum] of [['x', 0], ['y', 0], ['size', 0.1]]) {
      const value = layer[key];
      /* NaN / Infinity 在 typeof 上是 number，但比较为假，同样被拒绝 */
      if (typeof value !== 'number' || !(minimum <= value && value <= 1)) {
        throw new InvalidRequest('Invalid motif geometry');
      }
      clean[key] = roundTo(value, 4);
    }
    seen.add(id);
    normalized.push(clean);
  }
  return normalized;
}

export function advance(state, action, yarn, now, {
  layout = undefined,
  batchCount = undefined,
  layerId = undefined,
  locked = undefined,
  gestureDip = false,
  gestureSoakMs = undefined,
} = {}) {
  if (action === 'reweave') return newCloth(state.revision + 1);

  restoreDye(state);
  const finished = state.rows.length === SETUP.rowCount;

  if (action === 'weave' && !finished && (yarn === 'cotton' || yarn === 'indigo')) {
    state.rows.push(yarn);
  } else if (action === 'reset-dye' && finished && (state.dips || state.liftAfter)) {
    Object.assign(state, undyedBatch());
  } else if (action === 'dip' && finished && !state.liftAfter
    && state.oxidationUntil <= now && state.dips < SETUP.maxDips) {
    if (typeof gestureDip !== 'boolean') throw new InvalidRequest('Invalid gesture mode');
    if (batchCount !== undefined && batchCount !== null) {
      if (!Number.isInteger(batchCount) || batchCount < 1 || batchCount > SETUP.maxBatchCount) {
        throw new StateConflict(`布匹数量须为 1 至 ${SETUP.maxBatchCount} 之间的整数。`, snapshot(state, now));
      }
      if (state.dips && batchCount !== state.batchCount) {
        throw new StateConflict('重新浸染后才可以调整同批布匹的数量。', snapshot(state, now));
      }
      state.batchCount = batchCount;
    }
    state.dipStartedAt = now;
    state.liftAfter = gestureDip ? Math.max(1, now) : now + SETUP.soakMs;
    state.gestureDip = gestureDip;
    state.hung = false;
  } else if (action === 'lift' && state.liftAfter > 0 && state.liftAfter <= now) {
    let duration = Math.max(0, Math.min(SETUP.dyeCurve.maxSoakMs, now - state.dipStartedAt));
    if (state.gestureDip) {
      if (gestureSoakMs !== undefined && gestureSoakMs !== null
        && (!Number.isInteger(gestureSoakMs) || gestureSoakMs < 0)) {
        throw new InvalidRequest('Invalid tracked soak time');
      }
      duration = Math.min(duration, gestureSoakMs || 0);
    }
    state.dipStartedAt = 0;
    state.liftAfter = 0;
    state.gestureDip = false;
    if (duration) {
      state.dyeDepth = dyeDepth(state.dyeDepth, duration);
      state.dips += 1;
      state.dyeSamples.push({ dip: state.dips, soakMs: duration, depth: state.dyeDepth });
      state.oxidationUntil = now + SETUP.oxidationMs;
    }
  } else if (action === 'hang' && state.dips && !state.hung
    && !state.liftAfter && state.oxidationUntil <= now) {
    state.hung = true;
  } else if (action === 'motif-layout' && state.hung) {
    const nextLayout = validateLayout(layout);
    const before = (state.motifs || []).filter((layer) => layer.locked);
    const after = nextLayout.filter((layer) => layer.locked);
    if (canonical(before) !== canonical(after)) {
      throw new StateConflict('请先解锁图层，再修改该纹样。', snapshot(state, now));
    }
    state.motifs = nextLayout;
  } else if (action === 'motif-lock' && state.hung && typeof locked === 'boolean') {
    const layer = (state.motifs || []).find((item) => item.id === layerId);
    if (!layer) throw new StateConflict('当前纹样已不存在。', snapshot(state, now));
    if (locked) layer.locked = true;
    else delete layer.locked;
  } else {
    throw new StateConflict('这一步还不能进行，请按当前工序继续。', snapshot(state, now));
  }

  state.revision += 1;
  return state;
}

/* 锁定图层的前后比较：只关心值，不受键顺序影响 */
function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort()
      .map((key) => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  }
  return JSON.stringify(value);
}
