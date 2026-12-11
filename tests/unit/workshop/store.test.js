/* 工坊会话存储测试：老记录续写、服务重启后仍可读、revision 冲突、重织换布。
   与源仓库 test_workshop.py 的最后一个用例对应。 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SETUP, StateConflict, advance, newCloth, snapshot } from '../../../backend/workshop/state.js';
import { WorkshopStore } from '../../../backend/workshop/store.js';

const finishedCloth = () => ({ ...newCloth(), rows: Array.from({ length: 6 }, () => ['cotton', 'indigo']).flat() });

test('老作品的纹样可续写，服务重启后仍在，重织会换一块新布', () => {
  const directory = mkdtempSync(join(tmpdir(), 'workshop-store-'));
  const database = join(directory, 'workshop.sqlite3');
  let store = null;
  let reopened = null;
  try {
    const cloth = finishedCloth();
    advance(cloth, 'dip', null, 10_000);
    advance(cloth, 'lift', null, 12_000);
    advance(cloth, 'hang', null, 16_000);
    delete cloth.motifs;
    cloth.patternSample = 4;
    const previous = snapshot(cloth, 16_000);
    assert.equal('patternSample' in previous, false);
    assert.deepEqual(previous.motifs, []);

    const layout = [
      { id: 'a', motif: 'star', x: 0.15, y: 0.25, size: 0.2 },
      { id: 'b', motif: 'firework', x: 0.7, y: 0.6, size: 0.5 },
    ];

    store = new WorkshopStore(database);
    const { session } = store.read(null);
    /* 直接把老记录写回库，模拟升级前保存的作品 */
    const raw = new DatabaseSync(database);
    cloth.patternSample = 4;
    raw.prepare('UPDATE cloth SET state = ? WHERE id = ?').run(JSON.stringify(cloth), session);
    raw.close();

    const latest = store.change(session, {
      revision: previous.revision, action: 'motif-layout', motifs: layout,
    });
    store.close();
    store = null;

    reopened = new WorkshopStore(database);
    assert.deepEqual(reopened.read(session).state.motifs, layout);
    assert.throws(() => reopened.change(session, {
      revision: previous.revision, action: 'motif-layout', motifs: [],
    }), StateConflict);
    assert.deepEqual(reopened.read(session).state.motifs, layout);

    const fresh = reopened.change(session, { revision: latest.revision, action: 'reweave' });
    assert.deepEqual(fresh.motifs, []);
    assert.notEqual(fresh.clothId, cloth.clothId);
    reopened.close();
    reopened = null;
  } finally {
    if (store) store.close();
    if (reopened) reopened.close();
    rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test('同一会话的写入按 revision 顺序推进，冲突时带回当前快照', () => {
  const directory = mkdtempSync(join(tmpdir(), 'workshop-store-'));
  const store = new WorkshopStore(join(directory, 'workshop.sqlite3'));
  try {
    const { session, state } = store.read(null);
    assert.equal(state.revision, 0);
    const woven = store.change(session, { revision: 0, action: 'weave', yarn: 'indigo' });
    assert.deepEqual(woven.rows, ['indigo']);
    assert.equal(woven.revision, 1);
    assert.throws(
      () => store.change(session, { revision: 0, action: 'weave', yarn: 'indigo' }),
      (error) => error instanceof StateConflict && error.snapshot.revision === 1,
    );
  } finally {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test('没有会话时拒绝写入，并保持布匹数量上限', () => {
  const store = new WorkshopStore(':memory:');
  try {
    assert.throws(() => store.change(null, { revision: 0, action: 'weave' }), /请先重新打开工作坊/);
    const { session } = store.read(null);
    const full = Array.from({ length: SETUP.rowCount }, () => 'cotton');
    for (const [index, yarn] of full.entries()) {
      store.change(session, { revision: index, action: 'weave', yarn });
    }
    const dipped = store.change(session, { revision: SETUP.rowCount, action: 'dip', batchCount: 3 });
    assert.equal(dipped.dips, 0);
    assert.equal(dipped.batchCount, 3);
    assert.equal(dipped.liftAfter > 0, true);
  } finally {
    store.close();
  }
});
