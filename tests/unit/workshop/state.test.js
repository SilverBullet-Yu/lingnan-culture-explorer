/* 工坊状态机测试：与源仓库 test_workshop.py 的用例逐条对应，
   覆盖染料曲线、浸泡上限、同批布匹、晾晒时序、纹样校验与锁定保护。 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLUE_STEPS, InvalidRequest, SETUP, StateConflict, advance, newCloth, snapshot,
} from '../../../backend/workshop/state.js';

const finishedCloth = () => ({ ...newCloth(), rows: Array.from({ length: 6 }, () => ['cotton', 'indigo']).flat() });
const dip = (cloth, start, duration) => {
  advance(cloth, 'dip', null, start);
  return advance(cloth, 'lift', null, start + duration);
};

test('同一块布短浸与长浸得到不同深浅的蓝', () => {
  const brief = dip(finishedCloth(), 10_000, 1_000);
  const long = dip(finishedCloth(), 10_000, 4_500);
  assert.deepEqual(brief.rows, long.rows);
  assert.equal(brief.dips, long.dips);
  assert.ok(brief.dyeDepth < long.dyeDepth);
  assert.notEqual(snapshot(brief, 20_000).color, snapshot(long, 20_000).color);
});

test('浸泡时长封顶，继续浸染收益递减', () => {
  const cap = SETUP.dyeCurve.maxSoakMs;
  const cloth = dip(finishedCloth(), 10_000, cap * 10);
  const first = cloth.dyeDepth;
  assert.equal(first, dip(finishedCloth(), 10_000, cap).dyeDepth);
  assert.equal(cloth.dyeSamples[0].soakMs, cap);
  dip(cloth, 100_000, cap);
  assert.ok(cloth.dyeDepth > first);
  assert.ok(cloth.dyeDepth - first < first);
});

test('晾晒不改变布面，氧化未尽时不能挂布', () => {
  const cloth = dip(finishedCloth(), 10_000, 2_000);
  const checkpoint = snapshot(cloth, 12_000);
  assert.throws(() => advance(cloth, 'hang', null, 12_001), StateConflict);
  advance(cloth, 'hang', null, 12_000 + SETUP.oxidationMs);
  assert.equal(snapshot(cloth, 20_000).color, checkpoint.color);
  assert.deepEqual(cloth.dyeSamples, [{ dip: 1, soakMs: 2_000, depth: cloth.dyeDepth }]);
  assert.deepEqual(cloth.rows, checkpoint.rows);
});

test('手势浸染可立即提起，并按跟踪到的浸泡时长计算', () => {
  const cloth = finishedCloth();
  advance(cloth, 'dip', null, 10_000, { gestureDip: true });
  assert.equal(snapshot(cloth, 10_050).gestureDip, true);
  advance(cloth, 'lift', null, 10_420, { gestureSoakMs: 210 });
  assert.equal(cloth.dyeSamples[0].soakMs, 210);
  assert.equal(cloth.gestureDip, false);
});

test('手势时长限定为非负整数，非法值不改变浸染进度', () => {
  const cloth = finishedCloth();
  advance(cloth, 'dip', null, 10_000, { gestureDip: true });
  for (const duration of [true, -1, '200', 12.5]) {
    assert.throws(() => advance(cloth, 'lift', null, 10_300, { gestureSoakMs: duration }), InvalidRequest);
  }
  assert.equal(cloth.dips, 0);
  advance(cloth, 'lift', null, 10_300, { gestureSoakMs: 5_000 });
  assert.equal(cloth.dyeSamples[0].soakMs, 300);
});

test('中断的手势浸染提起后不额外增色', () => {
  const cloth = finishedCloth();
  advance(cloth, 'dip', null, 10_000, { gestureDip: true });
  advance(cloth, 'lift', null, 30_000);
  assert.deepEqual([cloth.dips, cloth.liftAfter, cloth.dyeDepth], [0, 0, 0]);
});

test('老记录缺少新字段时仍保留原来的蓝', () => {
  for (const [offset, color] of BLUE_STEPS.entries()) {
    const cloth = finishedCloth();
    for (const key of ['dyeDepth', 'dyeSamples', 'dipStartedAt', 'batchCount']) delete cloth[key];
    cloth.dips = offset + 1;
    assert.equal(snapshot(cloth, 20_000).color, color);
    assert.deepEqual(cloth.dyeSamples, []);
    assert.equal(snapshot(cloth, 20_000).batchCount, 1);
  }
});

test('同批布匹数量首次浸染时校验，晾晒前保持不变', () => {
  const cloth = finishedCloth();
  for (const invalid of [0, SETUP.maxBatchCount + 1, 2.5, '3', true]) {
    assert.throws(() => advance(cloth, 'dip', null, 10_000, { batchCount: invalid }), StateConflict);
    assert.deepEqual([cloth.batchCount, cloth.liftAfter, cloth.revision], [1, 0, 0]);
  }
  advance(cloth, 'dip', null, 10_000, { batchCount: 5 });
  advance(cloth, 'lift', null, 11_000);
  assert.throws(() => advance(cloth, 'dip', null, 15_000, { batchCount: 3 }), StateConflict);
  advance(cloth, 'dip', null, 15_000);
  advance(cloth, 'lift', null, 16_000);
  advance(cloth, 'hang', null, 20_000);
  assert.deepEqual([cloth.batchCount, cloth.dips, cloth.hung], [5, 2, true]);
});

test('重新浸染会清空计时与晾晒状态，并允许改数量', () => {
  for (const hung of [false, true]) {
    const cloth = finishedCloth();
    const identity = cloth.clothId;
    const rows = cloth.rows.slice();
    advance(cloth, 'dip', null, 10_000, { batchCount: 6 });
    let motifs = [];
    if (hung) {
      advance(cloth, 'lift', null, 12_000);
      advance(cloth, 'hang', null, 16_000);
      motifs = [{ id: 'a', motif: 'star', x: 0.5, y: 0.5, size: 0.34 }];
      advance(cloth, 'motif-layout', null, 16_000, { layout: motifs });
    }
    const fresh = snapshot(advance(cloth, 'reset-dye', null, 17_000), 17_000);
    assert.deepEqual([fresh.clothId, fresh.rows, fresh.motifs], [identity, rows, motifs]);
    assert.deepEqual([fresh.dips, fresh.dyeDepth, fresh.dyeSamples], [0, 0, []]);
    assert.deepEqual(
      [fresh.dipStartedAt, fresh.liftAfter, fresh.oxidationUntil, fresh.hung],
      [0, 0, 0, false],
    );
    assert.equal(fresh.color, SETUP.undyedColor);
    assert.throws(() => advance(cloth, 'lift', null, 17_100), StateConflict);
    advance(cloth, 'dip', null, 18_000, { batchCount: 2 });
    assert.equal(cloth.batchCount, 2);
    assert.equal(advance(cloth, 'reweave', null, 19_000).batchCount, 1);
  }
});

test('升级前保存的待提起浸染可以继续完成', () => {
  const cloth = finishedCloth();
  for (const key of ['dyeDepth', 'dyeSamples', 'dipStartedAt']) delete cloth[key];
  cloth.liftAfter = 10_000 + SETUP.soakMs;
  advance(cloth, 'lift', null, 12_000);
  assert.equal(cloth.dyeSamples[0].soakMs, 2_000);
  assert.equal(cloth.dipStartedAt, 0);
  const fresh = advance(cloth, 'reweave', null, 20_000);
  assert.deepEqual([fresh.dyeDepth, fresh.dyeSamples], [0, []]);
});

test('纹样只在晾晒后保存，且校验失败时至多整批不入库', () => {
  const cloth = dip(finishedCloth(), 10_000, 2_000);
  const bottom = { id: 'one', motif: 'stellar-rings', x: 0.240042, y: 0.5, size: 0.34 };
  const top = { id: 'two', motif: 'circle', x: 0.5, y: 0.5, size: 0.7 };
  assert.throws(() => advance(cloth, 'motif-layout', null, 16_000, { layout: [bottom, top] }), StateConflict);
  advance(cloth, 'hang', null, 16_000);
  advance(cloth, 'motif-layout', null, 16_000, { layout: [bottom, top] });
  const expected = [{ ...bottom, x: 0.24 }, top];
  assert.deepEqual(snapshot(cloth, 16_000).motifs, expected);
  const revision = cloth.revision;
  const invalidLayers = [
    null,
    [bottom, bottom],
    Array.from({ length: SETUP.motifLimit + 1 }, () => bottom),
    [bottom, { ...top, motif: 'unknown' }],
    [{ ...top, x: true }],
    [{ ...top, y: Number.NaN }],
    [{ ...top, size: 0.09 }],
    [{ ...top, locked: 'true' }],
  ];
  for (const invalid of invalidLayers) {
    assert.throws(() => advance(cloth, 'motif-layout', null, 16_000, { layout: invalid }), InvalidRequest);
    assert.deepEqual([cloth.motifs, cloth.revision], [expected, revision]);
  }
  assert.deepEqual(cloth.rows, Array.from({ length: 6 }, () => ['cotton', 'indigo']).flat());
  advance(cloth, 'motif-layout', null, 16_000, { layout: [] });
  assert.deepEqual(cloth.motifs, []);
});

test('锁定图层在解锁前拒绝任何改动', () => {
  const cloth = dip(finishedCloth(), 10_000, 2_000);
  advance(cloth, 'hang', null, 16_000);
  const first = { id: 'a', motif: 'star', x: 0.15, y: 0.25, size: 0.2 };
  const second = { id: 'b', motif: 'circle', x: 0.7, y: 0.6, size: 0.5 };
  advance(cloth, 'motif-layout', null, 16_000, { layout: [first, second] });
  advance(cloth, 'motif-lock', null, 16_000, { layerId: 'a', locked: true });
  const protectedLayer = { ...first, locked: true };
  const revision = cloth.revision;
  const attempts = [
    [second],
    [first, second],
    [{ ...protectedLayer, x: 0.8 }, second],
    [{ ...protectedLayer, size: 0.4 }, second],
  ];
  for (const attempt of attempts) {
    assert.throws(() => advance(cloth, 'motif-layout', null, 16_000, { layout: attempt }), StateConflict);
    assert.deepEqual([cloth.motifs, cloth.revision], [[protectedLayer, second], revision]);
  }
  const updated = { ...second, y: 0.7 };
  advance(cloth, 'motif-layout', null, 16_000, { layout: [updated, protectedLayer] });
  assert.deepEqual(cloth.motifs, [updated, protectedLayer]);
  advance(cloth, 'motif-lock', null, 16_000, { layerId: 'a', locked: false });
  advance(cloth, 'motif-layout', null, 16_000, { layout: [updated, { ...first, x: 0.8 }] });
  assert.equal(cloth.motifs[1].x, 0.8);
});
