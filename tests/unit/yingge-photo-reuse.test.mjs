import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const get=p=>readFileSync(new URL('../../'+p,import.meta.url));
const main=JSON.parse(get('public/assets/seed-data.json'));
const hero='pn-yingge-performance.png', role='pn-yingge-costume.jpg', team='pn-yingge-team.jpg', train='yg-train.png';
test('main route and scenes point at the four retained local images',()=>{
  // 照片校验基线取自 2026-12-06 的原图，独立检出无需库外原图。
  const cases=[
    [main.routes.find(x=>x.id==='route-yingge-before'),hero,/双槌腾跃/,'bea81249aad75821133fdb7389b5daa858e249077593f3d01f31cc022a937c07'],
    [main.scenes.find(x=>x.id==='scene-cz-yingge-role'),role,/脸谱、头饰与双槌/,'660d04ba6787ef5560ce1dd220db6106e5b19e551d5e102cc8a0869775bdfcb4'],
    [main.scenes.find(x=>x.id==='scene-cz-yingge-team'),team,/画面前排/,'09b27a3e4dd076d9a6599d9571bc097209980a44d494fe41460eae6c18c5fec4'],
    [main.scenes.find(x=>x.id==='scene-cz-yingge-legacy'),train,/多人英歌练习场景/,'c1121c1378d5083d0c30178cf7d10bbc8a22767c4b1bb4fb2dc2a006d51a0af0'],
  ];
  for(const [record,name,caption,sha256] of cases){
    assert.equal(record.cover_image,'yingge/assets/'+name);
    assert.match(record.cover_caption,caption);
    assert.doesNotMatch(record.cover_caption,/来源|供图/);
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

test('两地场景和标题使用定稿原件',()=>{
  const approved={
    'cs.webp':'731ca69c46ea6b659a39113840522204f287829290eb3d5c68eb76f05bcd1067',
    'hy.webp':'5ebd653996da960403093e67bfe3bd6517901ec6905ab17c1dc575199ba03589',
    'csTitle.webp':'ad0de4aefc1d0b00a628e182860496a171867e2d1b1e205b7ce14bb65074cca9',
    'hyTitle.webp':'58e922f51ebaf8e927b34d7f7e7daf065085ef2022e356b93448c6f62dc8a564',
  };
  for(const [file,digest] of Object.entries(approved)){
    assert.equal(createHash('sha256').update(get('public/assets/explore/'+file)).digest('hex'),digest,file);
  }
});

test('三地手记使用新版插画，五站主图与标题齐全',async()=>{
  const {folioArt}=await import('../../src/folio-art.js');
  for(const [key,scene,dish] of [['gz','arcade','dumplings'],['cs','drum','noodles'],['hy','indigo','tofu']]){
    assert.deepEqual(folioArt[key],{scene:'assets/folio/'+scene+'.webp',dish:'assets/folio/'+dish+'.webp'});
    for(const path of Object.values(folioArt[key])) assert.ok(get('public/'+path).length,path);
  }
  for(const key of ['arcade','hall','role','team','legacy']){
    for(const suffix of ['','-heading']) assert.ok(get('public/assets/stations/'+key+suffix+'.webp').length,key);
  }
});
