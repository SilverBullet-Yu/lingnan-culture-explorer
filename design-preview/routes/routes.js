(() => {
  const $ = s => document.querySelector(s);
  const photos = ["architecture/arcade-enning-142-140/route-daylight.webp","architecture/chen-clan-entrance-hall/route-daylight.webp","yingge/assets/pn-yingge-costume.jpg","yingge/assets/pn-yingge-team.jpg","yingge/assets/yg-train.png"].map(path=>"../../public/"+path);
  // 独立看样沿用当前工作副本的观察题和任务，不读写正式学习记录。
  const questions = [
  [
    [
      "下雨了，两家店都没开门。从 142 号走到 140 号，哪条路全程有楼板遮挡？",
      [
        "沿柱列外侧，贴着街边走到隔壁",
        "在临街柱列与后退的铺面之间走到隔壁",
        "走进 142 号铺面，从店里穿到 140 号"
      ],
      1,
      "临街柱列和后退的铺面之间留出了通廊，上方楼板跨过通廊。沿廊走既不用进店，也不用绕到柱外的街边。"
    ]
  ],
  [
    [
      "从前场走进正门厅，哪条路线与完整建筑上的入口位置相符？",
      [
        "登上台阶，沿前檐石柱横走到侧墙",
        "沿台阶下缘横走，绕到山墙外侧",
        "从前场登上台阶，穿过前檐石柱之间的门洞"
      ],
      2,
      "台阶与正面的门洞相对，前檐石柱分列入口两旁。顺着台阶向里走能穿过门洞，沿柱列横走只会经过门前。"
    ]
  ],
  [
    [
      "看到脸谱和成对的英歌槌时，你能分别认出什么？",
      [
        "演出时间与场地",
        "角色形象与表演装备",
        "队伍人数与座位"
      ],
      1,
      ""
    ],
    [
      "裁剪这张照片给同学看，怎样让人一眼看清舞者拿了几根英歌槌、分别握在哪只手里？",
      [
        "保留脸谱、头饰和一侧肩膀的近景",
        "保留一只手的握法和另一侧的袖口",
        "保留左右手和两根短槌的完整画面"
      ],
      2,
      "把画面里的两只手分别找到，就能核对每只手握着一根短槌。只拍脸谱或一只手，都无法说明另一只手拿着什么。"
    ]
  ],
  [
    [
      "变阵时，听共同提示和观察相邻队员分别有什么用？",
      [
        "只在散场时提示观众",
        "替代排练和队员交流",
        "提供节奏线索并维持队形协作"
      ],
      2,
      ""
    ],
    [
      "仅凭本页这张表演照片，哪一条可以直接写进观察记录？",
      [
        "前排队员和身旁队员的相对位置",
        "前排队员比身旁队员先迈出一步",
        "队员正随着快板鼓点一起叩槌"
      ],
      0,
      "照片定格了同一瞬间，可以比较相邻队员的站位。谁先迈步要看连续画面，鼓点快慢则要听声音或查阅记录。"
    ]
  ],
  [
    [
      "队员怎样做，能让英歌的动作与配合继续传下去？",
      [
        "队员持续学习、排练并参与表演",
        "仅由观众自行观看",
        "只保存服饰和道具"
      ],
      0,
      ""
    ],
    [
      "学校希望下一届新生也能接上这支英歌队。哪种安排最能把队员之间的配合传下去？",
      [
        "整理历届队服和双槌，请新生轮流讲解展品",
        "请队员分组带练，定期合排并轮流带新人",
        "录制整场表演，按队形变化剪成校园纪录片"
      ],
      1,
      "展品和录像能留下资料。分组带练、合排时，新人还要听节奏、看同伴位置并调整动作，学会后又能带下一届。"
    ]
  ]
];
  const stops = [
    ["恩宁路骑楼","雨落在街上，你会沿哪一侧走到隔壁？",
      "恩宁路街段实拍，非特定门牌 · 新华网李清摄 · 仅供内部预览",
      [[35,58,"楼板","抬头看看，二楼的楼板伸到了哪里？"],[48,69,"柱廊","沿柱子内侧找一找，店门与柱列之间有没有留出通道？门牌请对照模型。"]]],
    ["陈家祠正门厅","站在前场，从哪里登阶入内？",
      "陈家祠正门厅 · Shujianyang 摄 · CC BY-SA 4.0",
      [[39,62,"前檐石柱","从石柱之间往里看，哪一处能直接走进门厅？"],[55,74,"门洞与台阶","把视线从门洞向下移，看看台阶与入口怎样相对。"]]],
    ["脸谱与双槌","看清舞者的脸，再顺着两只手找到英歌槌。",
      "泥沟乡英歌表演者 · 深圳民俗摄影学会",
      [[58,23,"脸谱","看眼周的线条和额头的颜色，哪些细节构成了角色形象？"],[27,40,"双槌","一根向上，一根朝前。沿着两根槌身，找到握槌的两只手。"]]],
    ["队形与协作","站在队伍前方，找出相邻队员的位置。",
      "普宁英歌表演 · 普宁市人民政府门户网站",
      [[26,53,"前排站位","从脚下的落点比较队员之间的距离。照片能告诉你谁先迈步吗？"],[72,42,"相邻队员","看看彼此的朝向。变换队形时还需要听哪些共同提示？"]]],
    ["排练与传承","如果你是新队员，跟谁学、怎样合练？",
      "多人英歌练习 · 场景参考图，非特定传承人记录",
      [[32,46,"持槌动作","看前排队员双手的位置。练习这个动作时，哪些细节需要示范？"],[68,40,"合练间距","找出前后两排的位置关系，想想带新队员合练时怎样留出空间。"]]]
  ];
  const links = ["https://www.news.cn/politics/20251203/95d6884e736b4db4b4ca9b489399a74e/c.html","https://commons.wikimedia.org/wiki/File:Chen_Clan_Ancestral_Hall_2025.06_02.jpg"];
  const source=$("#source"), photo=$("#photo"), view=$("#view");
  const completed=new Set();
  let index=0, focus=null, markers=true, model=false, round=0;
  const isGz=()=>index<2;
  const end=()=>index===1||index===4;
  function layout(){
    if(!source.naturalWidth || model)return;
    const w=view.clientWidth,h=view.clientHeight;
    const ratio=source.naturalWidth/source.naturalHeight;
    const width=Math.min(w,h*ratio),height=width/ratio;
    photo.style.width=width+"px";photo.style.height=height+"px";
    const zoom=focus?(focus[2]==="双槌"?1.28:2.15):1;
    const pos=(size,extent,center)=>{
      if(extent*zoom<=size)return (size-extent*zoom)/2;
      return Math.min(0,Math.max(size-extent*zoom,size/2-extent*zoom*center/100));
    };
    photo.style.left=photo.style.top="0";
    photo.style.transform="translate("+pos(w,width,focus?.[0])+"px,"+pos(h,height,focus?.[1])+"px) scale("+zoom+")";
    $("#spots").hidden=!!focus||!markers;
    $("#detail").hidden=!focus;
    if(focus)$("#note").textContent=focus[3];
  }
  function reset(){
    const old=focus;focus=null;layout();
    if(old)$("#spots").children[stops[index][3].indexOf(old)]?.focus();
  }
  function switchModel(show){
    model=show;photo.hidden=show;
    $("#detail").hidden=true;$("#models").hidden=!show;
    $("#markers").hidden=show;
    $("#model").textContent=show?"回到实景":"三维模型";
    $("#models").replaceChildren();
    if(show){
      const frame=document.createElement("iframe");
      frame.title=stops[index][0]+"教学模型";
      frame.src=photos[index].replace("route-daylight.webp","index.html");
      $("#models").append(frame);
    }
    focus=null;
    layout();
    const credit=$("#credit");
    credit.textContent=show?"教学示意 · 可旋转、拆解和复位，非测绘复原":stops[index][2];
    if(!show && links[index]){
      const a=document.createElement("a");a.href=links[index];a.target="_blank";a.rel="noopener noreferrer";a.textContent="　出处";credit.append(a);
    }
  }
  function select(i){
    if(i!==index)markers=true;
    $("#markers").textContent=markers?"隐藏标记":"显示标记";
    $("#markers").setAttribute("aria-pressed",markers);
    index=i;round=0;
    const [name,prompt,,spots]=stops[i];
    const city=isGz()?"广州":"潮汕";
    $("#place").innerHTML=isGz()?"广州 · 荔湾<small>建筑与街巷</small>":"潮汕 · 普宁<small>英歌上场前</small>";
    $("#gz").setAttribute("aria-pressed",isGz());
    $("#cs").setAttribute("aria-pressed",!isGz());
    $("#step").textContent=city+"　/　0"+(isGz()?i+1:i-1)+"　·　0"+(isGz()?2:3);
    $("#title").textContent=name;
    $("#prompt").textContent=prompt;
    $("#model").hidden=!isGz();
    $("#audio").hidden=i!==4;
    $("#voice").pause();$("#voice").currentTime=0;
    $("#next").textContent=end()?"看行程":"下一站 →";
    $("#backdrop").style.backgroundImage='url("'+photos[i]+'")';
    source.src=photos[i];source.alt=stops[i][2];
    $("#spots").replaceChildren(...spots.map(spot=>{
      const btn=document.createElement("button");
      btn.className="pin";btn.style.left=spot[0]+"%";btn.style.top=spot[1]+"%";
      const label=document.createElement("span");label.textContent=spot[2];btn.append(label);
      btn.onclick=()=>{focus=spot;layout();$("#restore").focus();};return btn;
    }));
    switchModel(false);
    document.title=name+" · 岭南游纪";
  }
  function trip(){
    const list=$("#list");list.replaceChildren();
    stops.forEach(([name],i)=>{
      if(i===0||i===2){
        const title=document.createElement("h2");title.textContent=i===0?"广州 · 建筑与街巷":"潮汕 · 英歌上场前";list.append(title);
      }
      const btn=document.createElement("button");
      const img=new Image();img.src=photos[i];img.alt="";
      btn.append(img,name+(completed.has(i)?"　✓ 已试答":""));
      btn.setAttribute("aria-pressed",i===index);
      btn.onclick=()=>{$("#trip").close();select(i);};
      list.append(btn);
    });
    $("#menu").setAttribute("aria-expanded","true");$("#trip").showModal();
  }
  function ask(){
    const [prompt,answers,correct,explanation]=questions[index][round];
    const proceed=$("#continue"), response=$("#response");
    $("#label").textContent=stops[index][0]+" · "+(round?"文化任务":"观察判断");
    $("#question").textContent=prompt;
    response.textContent="";proceed.hidden=true;
    $("#options").replaceChildren(...answers.map((answer,i)=>{
      const btn=document.createElement("button");btn.textContent=answer;
      btn.onclick=()=>{
        for(const item of $("#options").children)item.setAttribute("aria-pressed",item===btn);
        const ok=i===correct;
        response.textContent=ok?"答对了。"+explanation:"再看一看。"+stops[index][3][i%2][3];
        proceed.hidden=!ok;
        if(!ok)return;
        if(round===questions[index].length-1)completed.add(index);
        proceed.textContent=round<questions[index].length-1?"试一试文化任务":end()?"查看完整行程":"去下一站 →";
      };
      return btn;
    }));
    if(!$("#paper").open)$("#paper").showModal();
    $("#options").firstChild.focus();
  }
  $("#continue").onclick=()=>{
    if(round<questions[index].length-1){round++;ask();return;}
    $("#paper").close();$("#next").click();
  };
  $("#quiz").onclick=()=>{round=0;ask();};
  $("#menu").onclick=trip;
  $("#trip").onclose=()=>$("#menu").setAttribute("aria-expanded","false");
  $("#next").onclick=()=>end()?trip():select(index+1);
  $("#model").onclick=()=>switchModel(!model);
  $("#markers").onclick=()=>{
    focus=null;markers=!markers;
    $("#markers").textContent=markers?"隐藏标记":"显示标记";
    $("#markers").setAttribute("aria-pressed",markers);layout();
  };
  $("#audio").textContent="听「食茶」";
  $("#audio").title="潮州话 · 食茶（喝茶），读音待母语者复核";
  $("#audio").onclick=async()=>{
    const voice=$("#voice");
    if(!voice.paused){voice.pause();return;}
    try{await voice.play();}catch{$("#prompt").textContent="读音未能播放，食茶意为喝茶。";}
  };
  $("#gz").onclick=()=>select(0);$("#cs").onclick=()=>select(2);
  $("#restore").onclick=reset;
  document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>b.closest("dialog").close());
  document.addEventListener("keydown",e=>{
    if(document.querySelector("dialog[open]"))return;
    if(e.key==="Escape" && focus)reset();
    if(e.key==="ArrowRight" && !end())select(index+1);
    if(e.key==="ArrowLeft" && index!==0 && index!==2)select(index-1);
  });
  source.onload=layout;
  window.addEventListener("resize",layout);
  select(location.hash==="#yingge"?2:0);
})();
