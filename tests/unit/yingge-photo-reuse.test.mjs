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
test('main home uses the performance photo and matching prompt',()=>{
  const home=get('src/pages/home.js').toString();
  assert.ok(home.includes('yingge/assets/'+hero));
  assert.match(home,/腾跃/);
  assert.match(home,/短槌分别举(?:到哪里|在什么位置)/);
  assert.doesNotMatch(JSON.parse(get('package.json')).scripts.generate,/generate-hero/);
});
