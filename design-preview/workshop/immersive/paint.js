// 两个入口共享同一台织机、同一缸水和同一块布的绘制方式。
window.createIndigoPainter = (canvas, reduced) => {
  "use strict";
  const ctx = canvas.getContext("2d");
  let rows, stage, blue, shuttle, depth, dips, phase, ripple, drag, lifted, offset, wind;
  const grain = new Image();
  grain.src = "../../../public/workshop/assets/cloth-grain.jpg";
  const clamp = v => Math.min(1,Math.max(0,v));
  const mix = (a,b,t) => a + (b-a)*t;
  const smooth = t => t*t*(3-2*t);
  const sample = Array.from({length:12},(_,i)=>i%4===1 || i%4===2);
  const fabric = document.createElement("canvas");
  fabric.width=420; fabric.height=480;
  const tex = fabric.getContext("2d");
  const palette = v=>[mix(168,22,v),mix(200,56,v),mix(222,99,v)];
  const color = arr=>"rgb("+arr.map(Math.round).join(",")+")";

  // 每行纬线与同一块实拍布纹合成，在三个工序中共用。
  function texture(rgb,t){
    const pattern=rows.length===12 || !stage?rows:sample;
    tex.fillStyle=color(rgb);tex.fillRect(0,0,420,480);
    tex.fillStyle="rgba(8,34,76,.76)";
    pattern.forEach((dark,i)=>{if(dark)tex.fillRect(0,i*40,420,40);});
    tex.globalCompositeOperation="multiply";
    if(grain.naturalWidth)tex.drawImage(grain,0,0,420,480);
    tex.globalCompositeOperation="source-over";
    tex.fillStyle="#fff5dc44";
    for(let i=0;i<420;i+=3)tex.fillRect(i,0,1,480);
    for(let i=0;i<480;i+=4)tex.fillRect(0,i,420,1);
    if(stage){
      for(let i=0;i<420;i+=2){
        const wave=Math.sin(i*.062+Math.sin(i*.024+t)*1.5)+.48*Math.cos(i*.137+t*.7);
        tex.fillStyle=wave>0?"rgba(255,241,201,"+wave*.12+")":"rgba(4,18,29,"+(-wave)*.24+")";
        tex.fillRect(i,0,2,480);
      }
    }
    tex.fillStyle="#ffefc489";tex.fillRect(6,0,2,480);tex.fillRect(410,0,2,480);
    tex.fillRect(0,473,420,2);
  }

  function loom(cg,t){
    const top=cg?312:290, bottom=cg?736:757;
    const half=y=>mix(cg?205:276,cg?301:421,(y-top)/(bottom-top));
    const mid=cg?460:452;
    const height=(bottom-top)*rows.length/12;
    texture([255,238,203],t);
    for(let i=0;i<height;i++){
      const width=half(bottom-i);
      ctx.drawImage(fabric,0,(rows.length*40-1-i*480/(bottom-top)),420,1,mid-width,bottom-i-1,width*2,1.25);
    }
    const y=bottom-height;
    const x=mid+(2*shuttle-1)*(half(y)-55);
    ctx.save();
    ctx.shadowColor="#100905bf";ctx.shadowBlur=7;ctx.shadowOffsetY=6;
    ctx.strokeStyle=blue?"#1c3c63":"#f4e3bf";ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(mid+(rows.length%2 ? 1 : -1)*half(y),y);ctx.lineTo(x,y);ctx.stroke();
    ctx.translate(x,y-12);ctx.rotate((shuttle-.5)*.12);
    const wood=ctx.createLinearGradient(0,-22,0,22);
    ["#502311","#efb46c","#9e5121","#592612","#c98749"].forEach((c,i)=>wood.addColorStop(i/4,c));
    ctx.fillStyle=wood;ctx.beginPath();ctx.moveTo(-105,0);
    ctx.bezierCurveTo(-57,-31,56,-31,105,0);ctx.bezierCurveTo(56,31,-57,31,-105,0);ctx.fill();
    ctx.shadowBlur=ctx.shadowOffsetY=0;
    ctx.fillStyle="#37190c";ctx.fillRect(-63,-10,126,20);
    for(let i=-47;i<48;i+=2){
      ctx.fillStyle=blue?(i%3?"#183563":"#567898"):(i%3?"#efdebb":"#b79568");
      ctx.fillRect(i,-10,2,20);
    }
    ctx.restore();
  }

  function dye(cg,t,now,img,side){
    const water=cg?598:711;
    const wave=(now-ripple)/1000;
    const strength=reduced.matches?0:Math.exp(-wave*1.6)*5+(drag?2:.75);
    // 只在缸口内重采样原图水面，沿入水点扩散波纹，木桶前沿保持不动。
    ctx.save();ctx.beginPath();
    ctx.ellipse(450,cg?520:720,cg?439:465,cg?179:170,0,0,Math.PI*2);ctx.clip();
    for(let y=water-145;y<water+184;y+=3){
      const dx=strength*Math.sin(y*.12-t*4);
      const dy=strength*Math.sin(Math.abs(y-water)*.18-t*6);
      ctx.drawImage(img,side+5,(y+dy)*side/900,side-10,3.4*side/900,dx-7,y,914,3.4);
    }
    ctx.restore();
    const lift=phase==="air" && !reduced.matches?clamp((now-lifted-380)/2600):1;
    const rgb=dips?palette(depth).map((v,i)=>mix([103,134,91][i],v,lift)):[253,232,195];
    texture(rgb,t);
    const y=water-410+offset*330;
    ctx.save();
    ctx.beginPath();ctx.rect(0,0,900,water);ctx.clip();
    for(let j=0;j<400;j+=2){
      const v=j/400;
      const x=450+v*v*8*Math.sin(t*2+v*4);
      const width=314-18*Math.sin(v*Math.PI)+6*Math.sin(v*8+t);
      ctx.drawImage(fabric,0,j*1.2,420,2.5,x-width/2,y+j,width,2.4);
    }
    const wet=ctx.createLinearGradient(0,water-75,0,water);
    wet.addColorStop(0,"#08254400");wet.addColorStop(1,"#06192aaf");
    ctx.fillStyle=wet;ctx.fillRect(290,water-75,320,75);
    ctx.restore();
    const stick=ctx.createLinearGradient(0,y-8,0,y+10);
    stick.addColorStop(0,"#fbd597");stick.addColorStop(.5,"#ae6b32");stick.addColorStop(1,"#492514");
    ctx.fillStyle=stick;ctx.fillRect(255,y-8,390,18);
    if(!reduced.matches && (offset>.04 || wave<1.8)){
      for(let i=0;i<4;i++){
        const f=(t*.63+i/4)%1;
        ctx.strokeStyle="rgba(217,240,249,"+((1-f)*.5)+")";
        ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(450,water,162+f*160,5+f*46,0,0,Math.PI);ctx.stroke();
      }
    }
    if(phase==="air" && !reduced.matches){
      ctx.fillStyle="#acdcf1b0";
      for(let i=0;i<13;i++){
        const dt=wave-i*.07;
        if(dt<0 || dt>.65)continue;
        ctx.beginPath();ctx.ellipse(312+(i*73)%273,water-12+330*dt*dt,2,5,0,0,Math.PI*2);ctx.fill();
      }
    }
  }
  function yard(cg,t){
    const y=(cg?307:280)+offset*320;
    texture(palette(depth),t);
    // 上沿固定在竹竿，布面受风的幅度随离杆距离增加。
    const sway=wind + Math.sin(t*1.8)*16+Math.sin(t*3)*6;
    const top=275;
    for(let x=0;x<420;x+=2){
      const u=x/420;
      const h=448+Math.sin(u*13-t*2)*6+Math.cos(u*6+t)*10;
      ctx.save();ctx.translate(top+u*350,y);
      ctx.transform(1,0,(sway+Math.sin(t*2+u*4)*4)/h,1,0,0);
      ctx.drawImage(fabric,x,0,2.1,480,0,0,2.1,h);
      ctx.restore();
    }
    const fold=ctx.createLinearGradient(0,y,0,y+32);
    fold.addColorStop(0,"#03132370");fold.addColorStop(.23,"#fff2cc65");fold.addColorStop(1,"#051f3800");
    ctx.fillStyle=fold;ctx.fillRect(top,y,350,32);
  }

  return (view, now) => {
    const {photos, style} = view;
    ({rows,stage,blue,shuttle,depth,dips,phase,ripple,drag,lifted,offset,wind=0} = view);
    const img=photos[style], cg=style==="render";
    const t=reduced.matches?0:now/1000;
    if(img.naturalWidth){
      const side=img.naturalWidth/3;
      ctx.drawImage(img,side*stage+1,0,side-2,img.naturalHeight,0,0,900,900);
      // 梭子经过时，原有经线随之分开、归位。
      if(!stage && !reduced.matches){
        const top=cg?312:290, bottom=cg?736:757;
        const end=bottom-(bottom-top)*rows.length/12;
        const pull=4*Math.sin(shuttle*Math.PI);
        for(let y=top;y<end;y+=3){
          const v=(y-top)/(bottom-top);
          const left=mix(cg?255:176,cg?159:31,v);
          const w=((cg?460:452)-left)*2;
          const dx=pull*Math.sin(Math.PI*(y-top)/(end-top));
          ctx.drawImage(img,side*left/900,side*y/900,side*w/900,side*3/900,left-dx,y,w+dx*2,3);
        }
      }
      if(!stage)loom(cg,t);
      else if(stage===1)dye(cg,t,now,img,side);
      else yard(cg,t);
    }
  };
};
