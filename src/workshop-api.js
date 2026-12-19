/* 墩头蓝工坊的会话接口：作品状态在后端，主站只读；清除时用 reweave 换一块空白坯布。 */
export function readWorkshopCloth(summary = true) {
  return fetch('/api/workshop', { credentials: 'same-origin', headers: summary ? {'X-Workshop-View':'summary'} : {} }).then(function (response) {
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.json();
  });
}

export async function readWorkshopAchievement() {
  const cloth=await readWorkshopCloth();
  if (!Array.isArray(cloth?.rows) || !Number.isInteger(cloth.dips)) throw Error('工坊记录不完整');
  const completed=cloth.completed===true || (cloth.rows.length===12 && cloth.dips>=1 && cloth.hung===true
    && !cloth.liftAfter && (!cloth.oxidationUntil || cloth.oxidationUntil<=cloth.serverTime));
  return {cloth,completed,participated:completed||cloth.rows.length>0};
}

/* 只描述后端返回的客观字段，不复制工坊自己的工序状态机。 */
export function describeWorkshopCloth(work) {
  const rows = Array.isArray(work.rows) ? work.rows.length : 0;
  const settings = work.settings || {};
  const dips = Number.isFinite(work.dips) ? work.dips : 0;
  const motifs = Array.isArray(work.motifs) ? work.motifs.length : 0;
  const depth = Number.isFinite(work.dyeDepth) ? Math.round(work.dyeDepth * 100) : 0;
  if (!rows && !dips && !motifs) return '还没有工坊作品。';
  return '已织 ' + rows + ' / ' + (settings.rowCount || 0) + ' 行 · 浸染 ' + dips + ' / ' + (settings.maxDips || 0) + ' 次 · 色深 ' + depth + '% · 纹样 ' + motifs + ' 个' + (work.hung ? ' · 已晾挂' : '');
}

/* 清除：先读当前 revision，再用 reweave 换一块空白坯布；后端不可用时返回 false。 */
export function resetWorkshopCloth() {
  return readWorkshopCloth(false).then(function (work) {
    return fetch('/api/workshop', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reweave', clearHistory: true, revision: work.revision }),
    });
  }).then(function (response) { return response.ok; }).catch(function () { return false; });
}
