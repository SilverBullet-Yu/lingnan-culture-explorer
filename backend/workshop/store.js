/* 工坊会话存储：一张 cloth 表按会话 id 保存 JSON 状态，表结构与源仓库的 SQLite 一致。
   读请求按需建号，写请求走事务，revision 冲突带上当前快照返回。 */
import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { InvalidRequest, StateConflict, advance, newCloth, nowMs, snapshot } from './state.js';

export class WorkshopStore {
  constructor(database) {
    if (database !== ':memory:') mkdirSync(dirname(database), { recursive: true });
    this.db = new DatabaseSync(database);
    this.db.exec('CREATE TABLE IF NOT EXISTS cloth (id TEXT PRIMARY KEY, state TEXT NOT NULL)');
    this.select = this.db.prepare('SELECT state FROM cloth WHERE id = ?');
    this.insert = this.db.prepare('INSERT INTO cloth (id, state) VALUES (?, ?)');
    this.update = this.db.prepare('UPDATE cloth SET state = ? WHERE id = ?');
  }

  /* 读取会话：没有会话或会话已失效时新建一块坯布，并返回新的会话号 */
  read(session, create = true) {
    const row = session ? this.select.get(session) : undefined;
    if (row) return { session, state: snapshot(JSON.parse(row.state), nowMs()) };
    // 查询地图、游记时，空档只返回空快照，不创建作品或更换会话。
    if (!create) return { session, state: snapshot(newCloth(), nowMs()) };
    const fresh = randomBytes(24).toString('hex');
    const state = newCloth();
    this.insert.run(fresh, JSON.stringify(state));
    return { session: fresh, state: snapshot(state, nowMs()) };
  }

  /* 推进一步工序：先校 revision，再交给状态机；任何异常都回滚，不写入半成品 */
  change(session, request) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const row = session ? this.select.get(session) : undefined;
      if (!row) throw new InvalidRequest('请先重新打开工作坊。');
      const state = JSON.parse(row.state);
      const now = nowMs();
      if (!Number.isInteger(request.revision) || request.revision !== state.revision) {
        throw new StateConflict('作品已在其他页面更新，当前进度已同步。', snapshot(state, now));
      }
      // 老版仅存工序；改变当前布前先保留已保存的达成事实，不生成历史日期。
      const completed = state.completed === true || (state.rows.length === 12 && state.dips >= 1
        && state.hung === true && !state.liftAfter && !(state.oxidationUntil > now));
      /* 重织会换一块新布：状态机返回的是新对象，必须用返回值落库 */
      const next = advance(state, request.action, request.yarn, now, {
        layout: request.motifs,
        batchCount: request.batchCount,
        layerId: request.layerId,
        locked: request.locked,
        gestureDip: Object.hasOwn(request, 'gestureDip') ? request.gestureDip : false,
        gestureSoakMs: request.gestureSoakMs,
      });
      if (!(request.action === 'reweave' && request.clearHistory === true) &&
          (completed || (request.action === 'hang' && next.hung))) next.completed = true;
      delete next.patternSample;
      this.update.run(JSON.stringify(next), session);
      this.db.exec('COMMIT');
      return snapshot(next, now);
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  close() {
    this.db.close();
  }
}
