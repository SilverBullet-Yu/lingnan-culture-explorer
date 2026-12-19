/* 到访顺序独立于学习进度；只在进入已知目的地后写入。 */
import {
  architectureRouteHash, architectureCompareHash, architectureStops, buildingHash,
  guangzhouRegionHash, places, yinggeRouteHash
} from './route-links.js';

export const TRAVEL_KEY = 'lingnan-travel';
const destinations = new Map([
  ...Object.values(places).map(place => [place.href, place.key]),
  [architectureRouteHash, 'gz'], [architectureCompareHash, 'gz'],
  ...architectureStops.map(stop => [buildingHash(stop.id), 'gz']),
  [yinggeRouteHash, 'cs'], ['#workshop', 'hy']
]);
const foodOrigins = new Map([
  ...Object.values(places).map(place => [place.href, place.key]),
  [guangzhouRegionHash, 'gz'], ['#region/region-cz', 'cs'],
  ['#culture/guangfu', 'gz'], ['#culture/chaoshan', 'cs'], ['#culture/kejia', 'hy']
]);
const keys = new Set(Object.values(places).map(place => place.key));

// 损坏或禁用时保留原值，避免把读取失败误判为首次到访后覆盖历史。
function loadTravel() {
  try {
    const raw = localStorage.getItem(TRAVEL_KEY);
    if (raw === null) return [];
    const legs = JSON.parse(raw);
    return Array.isArray(legs) && legs.every((key, i) => keys.has(key) && key !== legs[i - 1]) ? legs : null;
  } catch {
    return null;
  }
}

export function readTravel() {
  return loadTravel() ?? [];
}

export function recordTravel(hash, visit) {
  // 食桌共用一个地址。首页返回焦点也会带 city，不能凭它推断本次的来处。
  const key = hash === '#food-quiz' ? foodOrigins.get(visit?.from)
    : /^#scene\/scene-cz-yingge-(role|team|legacy)(\/task)?$/.test(hash) ? 'cs'
    : destinations.get(hash);
  if (!key) return;
  const legs = loadTravel();
  if (!legs || legs.at(-1) === key) return;
  legs.push(key);
  try {
    localStorage.setItem(TRAVEL_KEY, JSON.stringify(legs));
  } catch {
    // 存储额度不足时不阻断本次导航或其它学习记录。
  }
}
