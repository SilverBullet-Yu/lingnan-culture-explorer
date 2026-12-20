import {readFile,writeFile} from 'node:fs/promises';

const files=['arcade-enning-142-140','chen-clan-entrance-hall'];
const models=await Promise.all(files.map(async name=>{
  const path=new URL('../../public/architecture/'+name+'/index.html',import.meta.url);
  let html=await readFile(path,'utf8');
  for(const id of ['viewport','slider','reset','loading']){
    if(!html.includes('id="'+id+'"'))throw Error(name+' / '+id);
  }
  // 在离线副本中保留构件身份，正式模型不变。
  function inject(anchor,replacement){
    if(html.split(anchor).length!==2)throw Error(name+' 模型结构已改变 '+anchor);
    html=html.replace(anchor,()=>replacement);
  }
  if(name.startsWith('arcade')){
    inject('let X=D.layer+":"+D.material;',`let part=D.layer;
      if(part==="shops" && /^(column|front-column|pier-|capital)/.test(D.role))part="columns";
      if(part==="shops" && /^(straight-|lintel-)/.test(D.role))part="beam";
      if(part==="upper" && /window|pane|band-|mullion|accent-light/.test(D.role))part="windows";
      let X=D.layer+":"+D.material+":"+part;`);
    inject('X.name=D,X.castShadow','X.userData.part=D.split(":")[2],X.name=D,X.castShadow');
    inject('ei("loading").hidden=!0','window.study={roots:Object.values(s),camera:v,paint:C},ei("loading").hidden=!0');
  }else{
    inject('document.querySelector("#loading").hidden=!0','window.study={roots:u,camera:te,paint:()=>a.render(o,te)},document.querySelector("#loading").hidden=!0');
  }
  return html.replace('<link rel="stylesheet" href="../observation-paper.css">',`<style>
    html{color-scheme:light!important} html,body,main,.view,#viewport{margin:0!important;padding:0!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-height:0!important;min-width:0!important;display:block!important;overflow:hidden!important;border:0!important;border-radius:0!important;background:transparent!important}
    header,footer,aside,.card,#annotations,#callouts,#state,body:before,body:after,.view:before,.view:after{display:none!important}
    canvas{display:block;width:100%;height:100%}
    #loading:not([hidden]){color:#294b43;background:#fff9ed;position:absolute;top:45%;left:50%;transform:translateX(-50%)}
    </style>`);
}));
await writeFile(new URL('models.js',import.meta.url),'const models='+JSON.stringify(models)+';\n');
