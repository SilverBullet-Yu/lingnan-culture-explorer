// 地点手记、图录与食桌使用同一幅地方插画。实景照片与学生作品由各页面读取。
export const folioArt = {
  gz: { scene: 'assets/folio/arcade.webp', dish: 'assets/folio/dumplings.webp' },
  cs: { scene: 'assets/folio/drum.webp', dish: 'assets/folio/noodles.webp' },
  hy: { scene: 'assets/folio/indigo.webp', dish: 'assets/folio/tofu.webp' },
};

// 按站点编号选图，题字和场景图共用文件名，调换行程顺序也能对应原站。
function stationImages(name) {
  return { scene: 'assets/stations/' + name + '.webp', heading: 'assets/stations/' + name + '-heading.webp' };
}

export const stationArt = {
  'arcade-typical': stationImages('arcade'),
  'chen-clan-entrance-hall': stationImages('hall'),
  'scene-cz-yingge-role': stationImages('role'),
  'scene-cz-yingge-team': stationImages('team'),
  'scene-cz-yingge-legacy': stationImages('legacy'),
};

export const markerImage = key => 'assets/journey-map/' + key + 'tag.webp';
