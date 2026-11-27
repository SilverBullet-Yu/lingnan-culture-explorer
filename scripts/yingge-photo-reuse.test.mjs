import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const get=p=>readFileSync(new URL('../'+p,import.meta.url));
const main=JSON.parse(get('public/assets/seed-data.json'));
const sub=JSON.parse(get('public/yingge/assets/seed-data.json'));
const hero='pn-yingge-performance.png', role='pn-yingge-costume.jpg', team='pn-yingge-team.jpg';
test('routes and scenes point at credited local photos while legacy stays unchanged',()=>{
  const cases=[[main.routes.find(x=>x.id==='route-yingge-before'),hero,'10-表演-普宁英歌舞姿.png'],[main.scenes.find(x=>x.id==='scene-cz-yingge-role'),role,'06-表演-泥沟乡英歌.jpg'],[main.scenes.find(x=>x.id==='scene-cz-yingge-team'),team,'09-表演-普宁英歌现场.jpg']];
  for(const [record,name,original] of cases){
    assert.equal(record.cover_image,'yingge/assets/'+name);
    assert.match(record.cover_caption,/来源|供图/);
    assert.deepEqual(get('public/'+record.cover_image),get('../普宁英歌图片素材/'+original));
  }
  assert.equal(main.scenes.find(x=>x.id==='scene-cz-yingge-legacy').cover_image,'yingge/assets/yg-train.png');
  const gz=[main.routes.find(x=>x.id==='route-arcade-market'),...main.scenes.filter(x=>['scene-gz-qilou','scene-gz-street'].includes(x.id))];
  for(const record of gz) assert.equal(record.cover_image,'assets/gz-arcade.png');
  assert.match(main.scenes.find(x=>x.id==='scene-cz-yingge-legacy').cover_caption,/多人英歌练习场景/);
  assert.doesNotMatch(get('public/assets/seed-data.json').toString(),/gz-arcade\.webp|yg-legacy\.svg/);
  assert.doesNotMatch(get('src/pages/home.js').toString(),/gz-arcade\.webp/);
  assert.doesNotMatch(get('yingge/src/story/people.js').toString(),/yg-legacy\.svg/);
});
test('shared hero uses performance photo and matching prompt, without generating the retired hero',()=>{
  assert.equal(sub.culture.hero_image,'assets/'+hero);
  assert.match(sub.culture.hero_alt,/腾跃/);
  assert.match(get('src/pages/home.js').toString(),/短槌分别举在什么位置/);
  assert.match(get('src/pages/yingge-entry.js').toString(),new RegExp(hero));
  assert.doesNotMatch(JSON.parse(get('package.json')).scripts.generate,/generate-hero/);
});
