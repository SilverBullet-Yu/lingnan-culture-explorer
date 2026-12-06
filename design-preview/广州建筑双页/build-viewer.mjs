/* 从原型现行离线包派生样稿，不修改原件或模型构建。 */
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
const original = new URL('../../public/architecture/chen-clan-entrance-hall/index.html', import.meta.url);
const target = new URL('./viewer-preview.html', import.meta.url);
const source = await readFile(original, 'utf8');
assert.equal(source.split('</style>').length,2,'原观赏包的样式边界已变化');
assert.match(source, /id="model-data"/);
assert.equal(source.split('</body>').length,2,'原观赏包结束标记已变化');
const bridge = `
<script>
(() => {
  if (window.parent === window) return;
  const loading=document.getElementById('loading'), slider=document.getElementById('slider');
  const report=state=>window.parent.postMessage({type:'lingnan-preview-3d',state},'*');
  const observer=new MutationObserver(read);
  function read(){
    if(loading.textContent.includes('无法加载')){observer.disconnect();report('failed');}
    else if(loading.hidden&&!slider.disabled){
      observer.disconnect();
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)for(const id of ['auto','dust'])document.getElementById(id).disabled=true;
      document.querySelector('#viewport canvas')?.addEventListener('webglcontextlost',()=>report('failed'),{once:true});
      report('ready');
    }
  }
  observer.observe(loading,{attributes:true,childList:true,subtree:true,characterData:true});
  observer.observe(slider,{attributes:true,attributeFilter:['disabled']});
  read();
})();
</script>
`;
await writeFile(target,source.replace('</style>','</style><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="viewer-paper.css">').replace('</body>',()=>bridge+'</body>'),'utf8');
console.log('已生成本地样稿专用观赏器');
