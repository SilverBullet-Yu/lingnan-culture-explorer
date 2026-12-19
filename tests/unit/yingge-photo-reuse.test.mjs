import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const get=p=>readFileSync(new URL('../../'+p,import.meta.url));
const main=JSON.parse(get('public/assets/seed-data.json'));
const hero='pn-yingge-performance.png', role='pn-yingge-costume.jpg', team='pn-yingge-team.jpg', train='yg-train.png';
test('main route and scenes point at the four retained local images',()=>{
  // SHA-256 基线来自 2026-12-06 旧英歌互动分页归档，独立检出无需库外原图。
  const cases=[
    [main.routes.find(x=>x.id==='route-yingge-before'),hero,/来源|供图/,'bea81249aad75821133fdb7389b5daa858e249077593f3d01f31cc022a937c07'],
    [main.scenes.find(x=>x.id==='scene-cz-yingge-role'),role,/来源|供图/,'660d04ba6787ef5560ce1dd220db6106e5b19e551d5e102cc8a0869775bdfcb4'],
    [main.scenes.find(x=>x.id==='scene-cz-yingge-team'),team,/来源|供图/,'09b27a3e4dd076d9a6599d9571bc097209980a44d494fe41460eae6c18c5fec4'],
    [main.scenes.find(x=>x.id==='scene-cz-yingge-legacy'),train,/多人英歌练习场景/,'c1121c1378d5083d0c30178cf7d10bbc8a22767c4b1bb4fb2dc2a006d51a0af0'],
  ];
  for(const [record,name,caption,sha256] of cases){
    assert.equal(record.cover_image,'yingge/assets/'+name);
    assert.match(record.cover_caption,caption);
    assert.equal(createHash('sha256').update(get('public/'+record.cover_image)).digest('hex'),sha256,name);
  }
  assert.equal(main.architecture_reading.cover_image,'assets/gz-arcade.png');
  assert.doesNotMatch(get('public/assets/seed-data.json').toString(),/gz-arcade\.webp|yg-legacy\.svg/);
  assert.doesNotMatch(get('src/pages/home.js').toString(),/gz-arcade\.webp/);
});
test('地区资料保留表演照片，潮汕场景改用队阵与对应的观察问题',()=>{
  const regions=get('src/pages/regions.js').toString();
  assert.ok(regions.includes('yingge/assets/'+hero));
  assert.match(regions,/腾跃/);
  assert.match(regions,/两手各握着一支表演用的英歌槌/);
  const view=get('src/pages/guangzhou-explore.js').toString();
  assert.match(view,/双槌举到的位置一样吗/);
  assert.match(view,/只看这一刻，能判断鼓点快慢吗/);
  assert.doesNotMatch(JSON.parse(get('package.json')).scripts.generate,/generate-hero/);
});

test('两地场景使用定稿原件，不能误删同名菜图或将旧版潮汕放回生产目录',()=>{
  const approved={
    'cs.webp':'731ca69c46ea6b659a39113840522204f287829290eb3d5c68eb76f05bcd1067',
    'hy.webp':'5ebd653996da960403093e67bfe3bd6517901ec6905ab17c1dc575199ba03589',
    'csTitle.webp':'ad0de4aefc1d0b00a628e182860496a171867e2d1b1e205b7ce14bb65074cca9',
    'hyTitle.webp':'58e922f51ebaf8e927b34d7f7e7daf065085ef2022e356b93448c6f62dc8a564',
    'csDish.webp':'54febc76ad3a0e9cc6af8ea70af2a195a3b13df5dbd3f43360eceb7c9d21c59e',
    'hyDish.webp':'74a7c4e307cd80b55dd0a7e9a8b88db76d154a476e6a558a062c4de871c65dd9',
    'csSketch.webp':'33eb9ef4eb06f24c5915d5639a1f9f3f24c9031854cee4866d8d65c0cd8357c6',
    'hySketch.webp':'4098bdadb06f8b049acf97f70e22db595ffb851bb146a78003a15d02713ee740',
  };
  for(const [file,digest] of Object.entries(approved)){
    assert.equal(createHash('sha256').update(get('public/assets/explore/'+file)).digest('hex'),digest,file);
  }
});
