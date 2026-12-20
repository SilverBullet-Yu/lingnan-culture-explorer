const $=s=>document.querySelector(s);
const frame=$('iframe'),slider=$('#split'),note=$('textarea');
const buildings=[
 {name:'恩宁路骑楼',place:'广州 · 西关　／　01',prompt:'两家店铺之间，哪些地方是相通的？写下你在图纸或模型里发现的细节。',cards:[
 ['街上的路，楼下的廊','从首层平面看，铺面退到了柱子后面。楼上是房间，楼下临街的一段却留给行人。相邻店铺这样并排建起来，廊道就能连成一条街。','https://wglj.gz.gov.cn/visitgz/f/res/doc/北京路文化核心区导游词.pdf#page=75'],
 ['一条街，两张脸','广州许多骑楼建于二十世纪初。即使柱廊相连，店面的样子也各有不同。对照模型，看看哪一栋有连续的彩玻窗带，哪一栋顶部有浅弧形装饰。','https://ghzyj.gz.gov.cn/attachment/7/7075/7075471/2745317.pdf#page=2']]},
 {name:'陈家祠正门厅',place:'广州 · 荔湾　／　02',prompt:'假如带同学来看正门厅，你想指给他看哪个细节？为什么？',cards:[
 ['祠堂为什么叫书院？','陈家祠又称陈氏书院，1888 年开始筹建。广东多地的陈氏族人共同出资。过去，族中子弟来广州备考或办事时，可以在这里暂住。','https://wglj.gz.gov.cn/ztmb/gzhyn/ajjq/4a/content/post_9773088.html'],
 ['从屋脊看到柱脚','陈家祠把陶塑、木雕、石雕等工艺用在建筑上。试着把屋面和柱列分开，看看它们各在什么位置。模型简化了装饰，想看具体纹样，可以从出处查看实景。','https://wglj.gz.gov.cn/ztmb/gzhyn/ajjq/4a/content/post_9773088.html']]}
];
let current=0,flat=false,ready=false;
const notes=['',''],saved=[true,true];
const key=i=>'lingnan.architecture.reflection.'+i;
for(let i=0;i<2;i++){
  try{notes[i]=localStorage.getItem(key(i))||''}catch{saved[i]=false}
}
function report(){
  $('#saved').textContent=!saved[current]?'仅本页保留，请导出':note.value?'已保存在此浏览器':'按建筑分别保存';
}
note.oninput=()=>{
  notes[current]=note.value;
  try{localStorage.setItem(key(current),note.value);saved[current]=true}catch{saved[current]=false}
  report();
};
$('#export').onclick=()=>{
  const text=buildings.map((b,i)=>b.name+'\n'+(notes[i]||'（未填写）')).join('\n\n');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['﻿岭南营造手记\n\n'+text],{type:'text/plain;charset=UTF-8'}));
  link.download='岭南营造手记.txt';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
const library=[
 {
  columns:['临街廊柱','立在街道一侧，与后退的店面围出一条长廊。','西关的骑楼街上，行人可以沿柱列从一家店走到下一家。试着数一数，两栋相邻骑楼各有几根临街柱？',0],
  beam:['柱间横梁','在模型里，横梁连接相邻柱顶，楼板位于上方。','从正面观察梁和柱围出的开间，找出行人可以通过的位置。模型仅示意构件位置，不能据此判断原建筑的受力方式。',0],
  shops:['首层铺面','围合店铺，门窗朝向廊道，店门比柱列更靠里。','近代广州商业街常把营业空间放在楼下。沿侧面看，店门前留出的地方怎样让人停步看货？',0],
  slab:['跨廊楼板','跨过首层通廊，下面是廊顶，上面连接二楼。','骑楼的“骑”字可以从这里理解。商铺前的通路上方仍有楼面，街道通行和楼上使用得以并存。',0],
  upper:['上层楼身与阳台','墙体围合楼上空间，阳台和栏杆构成临街的外缘。','广州许多骑楼建于二十世纪初。相邻铺面上方的栏杆和墙面各有做法，从街上就能辨认不同人家的立面。',1],
  windows:['窗带与窗框','窗洞引入光线，窗框把开口分成小格。','看 142 号，三层的彩玻连成窗带，二层的窗各自分开。再看 140 号，窗是怎样分格的？可对照保护利用规划第 68、82 页。','https://ghzyj.gz.gov.cn/sjb/xw/tzgg/content/post_4904250.html'],
  crown:['屋顶与山花','屋顶封住上部，女儿墙围住屋面边缘，山花勾出正面的轮廓。','广州骑楼常借用西式山头装饰。对照两栋楼，找一找哪一栋的屋顶中央有一道浅弧。','https://zfcj.gz.gov.cn/attachment/7/7676/7676752/9902045.pdf#page=36'],
  ground:['街面与通廊铺地','铺地连接各间店铺，路缘标出廊道与街面的分界。','骑楼街的公共生活也发生在脚下。把视线沿地面移过去，会发现建筑有分户，廊道却可以接续。',0]
 },
 {
  columns:['前檐石柱与横枋','柱础托住柱身，柱顶由横枋连接，共同形成前檐的支承框架。','陈家祠把石雕等工艺融入建筑。模型简化了装饰，仍可看到柱础、柱身、柱头的层次。数一数柱间有几开间。',0],
  roof:['硬山屋面与屋脊','两坡瓦面在顶部相接成脊，屋面覆盖门厅。','陈家祠以陶塑、灰塑等装饰工艺闻名。看屋脊中段和两侧的高低，模型保留轮廓，未复原具体人物故事。',0],
  gable:['封火山墙','高出屋面的墙体有助于阻隔火势蔓延。','在门厅模型里，屋面两端各有一道山墙，中间还有两道。转到俯视图数一数，再从右侧观察墙与屋坡怎样相接。这里的墙体仅作示意。','https://jjc.slxy.edu.cn/info/1992/2166.htm'],
  wall:['围护墙体','围合门厅，界定室内外空间。临街墙体中部留出入口。','陈家祠的砖雕是建筑装饰的一部分。这里省略细部纹样，侧面和背面也未经实测，适合观察墙与柱的前后关系。',0],
  gate:['正门与门框','门框限定进出的开口，门额位于上方，两侧有石鼓。','陈家祠又称陈氏书院，1888 年开始筹建。过去，广东多地陈氏族人到广州备考或办事时，可在这里暂住。',0],
  platform:['台基与踏步','台基承托建筑，踏步把前场地面与较高的门厅连接起来。','对照正门厅实拍，从前场登阶，再穿过柱间进入正门。看看台阶对着哪几个开间。','https://commons.wikimedia.org/wiki/File:Chen_Clan_Ancestral_Hall_2025.06_02.jpg']
 }
];
let viewer,drawn=false;
const chosen=[null,null];
const sheet=$('#drawing');
const views=['正视图','右视图','俯视图','局部轴测'];
const fmt=n=>n.toFixed(2);
const ids=()=>Object.keys(library[current]);
const number=id=>String(ids().indexOf(id)+1).padStart(2,'0');
function selectPart(id){
  if(!viewer)return;
  chosen[current]=id;
  viewer.select(id);
  card();
  if(flat)draw();
}
function card(){
  const id=chosen[current];
  const part=viewer?.parts.find(p=>p.id===id);
  const b=buildings[current];
  const [title,role,story,src]=id?library[current][id]:[b.name,'点击图纸或模型上的构件，查看它的作用。',b.cards[0][1],0];
  $('h2').textContent=title;
  $('#num').textContent=id?number(id)+' / '+ids().length:'整栋';
  $('#function').textContent=role;
  $('#story').textContent=story;
  $('article a').href=typeof src==='string'?src:b.cards[src][2];
  $('#metrics').textContent=part?dimensions(part):'';
  $('#live').textContent=id?'联动模型　/　'+title:'联动模型　/　点击选取';
  const options=$('#choices');
  if(options.dataset.building!==String(current)){
    options.dataset.building=String(current);
    options.replaceChildren();
    for(const key of [null,...ids()]){
      const button=document.createElement('button');
      button.textContent=key?library[current][key][0].split('与')[0]:'整体';
      button.dataset.part=key||'';
      button.onclick=()=>selectPart(key);
      options.append(button);
    }
  }
  for(const btn of options.children)btn.setAttribute('aria-pressed',String(btn.dataset.part===(id||'')));
}
function dimensions(p){
  const size=[0,2,1].map(i=>fmt(p.hi[i]-p.lo[i]));
  return '构件组外包尺寸 · 宽 × 深 × 高（模型值）\n'+size.join(' × ')+(current?' 米':' 模型单位');
}
$('#flip').onclick=()=>selectPart(ids()[(ids().indexOf(chosen[current])+1)%ids().length]);
function mode(isFlat){
  flat=isFlat;
  sheet.hidden=!flat;
  frame.title=flat?'联动模型，拖动旋转并点击构件':'建筑模型，可拖动旋转和滚轮缩放';
  $('.controls').hidden=flat;
  $('.board').classList.toggle('paper',flat);
  $('#plan').setAttribute('aria-pressed',String(flat));
  $('#space').setAttribute('aria-pressed',String(!flat));
  $('#caption').textContent=flat?'点选构件查看局部 · 各图独立缩放 · 尺寸为模型包围范围':'点选构件 · 拖动旋转 · 滚轮或双指缩放';
  if(flat&&viewer){
    draw();
  }
}
function draw(){
  const id=chosen[current];
  const plots=$('#plots');
  const plans=viewer.plans();
  $('#code').textContent='A–0'+(current+1);
  if(!drawn){
    plots.replaceChildren();
    views.forEach((name,i)=>{
      const view=document.createElement('div');
      view.innerHTML='<div class="figure"><canvas></canvas></div><small></small>';
      const canvas=view.querySelector('canvas');
      if(i<3)canvas.onclick=e=>{
        const r=canvas.getBoundingClientRect();
        const key=plans[i].hit((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
        if(key)selectPart(key);
      };
      plots.append(view);
    });
    drawn=true;
  }
  const focus=id||'columns';
  const detail=viewer.detail(id);
  [...plans,detail].forEach((plan,i)=>{
    const panel=plots.children[i],figure=panel.firstElementChild;
    panel.hidden=false;
    plan.paint(figure.firstElementChild,id);
    figure.style.setProperty('--span',plan.extentX+'%');
    figure.style.setProperty('--rise',plan.extentY+'%');
    figure.dataset.width=fmt(plan.width);
    figure.dataset.height=fmt(plan.height);
    panel.lastElementChild.textContent=(i===3&&!id?'整体 · 点选构件查看详图':i===3?'详图 '+number(focus)+' · '+library[current][focus][0]:('0'+(i+1)+'　'+views[i]));
  });
  $('#technical').textContent=buildings[current].name+'　│　'+(current?'面阔五间 · 进深三间　│　单位 米':'142 号 · 140 号　│　单位 模型单位')+'　│　各视图独立比例';
}
function enable(ok){
  ready=ok;
  document.querySelectorAll('.controls button,input').forEach(b=>b.disabled=!ok);
}
function split(value){
  if(!ready)return;
  const input=frame.contentDocument.getElementById('slider');
  input.value=value;
  input.dispatchEvent(new frame.contentWindow.Event('input',{bubbles:true}));
  slider.value=value;
  $('output').textContent=value+'%';
}
slider.oninput=()=>split(slider.value);
$('#whole').onclick=()=>split(0);
$('#parts').onclick=()=>split(100);
$('#reset').onclick=()=>{
  frame.contentDocument.getElementById('reset').click();
  split(0);
};
$('#plan').onclick=()=>mode(true);
$('#space').onclick=()=>mode(false);
const tabs=[...document.querySelectorAll('nav button')];
function select(i){
  current=i;
  viewer=null;drawn=false;
  $("#plots").replaceChildren();$("#technical").textContent="";$("#code").textContent="…";
  const b=buildings[i];
  tabs.forEach((t,n)=>t.setAttribute('aria-pressed',String(n===i)));
  $('h1').textContent=b.name;
  $('#place').textContent=b.place;
  note.placeholder=b.prompt;
  note.value=notes[i];
  card();report();
  enable(false);
  slider.value=0;
  $('output').textContent='0%';
  frame.onload=()=>{
    const doc=frame.contentDocument;
    const input=doc.getElementById('slider');
    if(!input || i!==current)return;
    if(doc.getElementById('labels')?.checked)doc.getElementById('labels').click();
    function init(){
      if(input.disabled||doc!==frame.contentDocument||viewer)return;
      const api=frame.contentWindow.study;
      viewer=Draft.connect(api,doc.querySelector('#viewport canvas'),i===1,selectPart);
      enable(true);
      selectPart(chosen[i]);
    }
    if(!input.disabled)init();
    else new MutationObserver((_,observer)=>{
      if(!input.disabled){observer.disconnect();init()}
    }).observe(input,{attributes:true,attributeFilter:['disabled']});
  };
  frame.srcdoc=models[i];

  mode(flat);
}
tabs.forEach((t,i)=>t.onclick=()=>{if(i!==current)select(i)});
select(0);

