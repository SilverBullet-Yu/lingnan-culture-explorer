import * as T from 'three';

export const pillars = Array.from({length:12},(_,i)=>i*4-22);
export const edge = 1.85;
export const opening = 1.45;

export function build(scene){
  let seed=47;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const box=new T.BoxGeometry(), round=new T.SphereGeometry(1,16,12);
  const batches=new Map();
  function shape(material,x,y,z,w,h,d,geo=box){
    const obj=new T.Object3D();
    obj.position.set(x,y,z);
    obj.scale.set(w,h,d);
    if(!batches.has(material))batches.set(material,new Map());
    const group=batches.get(material);
    if(!group.has(geo))group.set(geo,[]);
    group.get(geo).push(obj);
    return obj;
  }
  function texture(draw,repeat=1){
    const paper=document.createElement('canvas');
    paper.width=paper.height=512;
    const c=paper.getContext('2d');
    draw(c);
    const map=new T.CanvasTexture(paper);
    map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(repeat,repeat);
    map.anisotropy=4;
    return map;
  }
  function surface(color,map=null,glow=0){
    return new T.MeshStandardMaterial({color,map,roughness:.79,emissive:glow});
  }
  function grain(c,n){
    for(let j=0;j<n;j++){
      c.fillStyle=rand()>.5?'#fff2':'#16090020';
      c.fillRect(rand()*512,rand()*512,rand()*3,rand()*2);
    }
  }
  const plaster=texture(c=>{
    c.fillStyle='#fffcf0';c.fillRect(0,0,512,512);grain(c,62000);
  });
  const wood=surface(0x71402a,texture(c=>{
    c.fillStyle='#eccca2';c.fillRect(0,0,512,512);
    for(let j=0;j<650;j++){
      c.fillStyle=rand()>.5?'#25100326':'#ffddb312';
      c.fillRect(rand()*512,rand()*512,rand()*4,rand()*400);
    }
  }));
  const tile=surface(0xffffff,texture(c=>{
    c.fillStyle='#564f43';c.fillRect(0,0,512,512);
    for(let x=0;x<512;x+=64)for(let y=0;y<512;y+=64){
      c.fillStyle=['#c3b6a1','#b8ae9e','#ccbfab','#bcaf9c'][Math.floor(rand()*4)];
      c.fillRect(x+1,y+1,62,62);
      c.fillStyle='#596963';
      for(const dx of [0,48])for(const dy of [0,48]){
        c.beginPath();c.moveTo(x+dx*1.25+2,y+dy*1.25+2);
        c.lineTo(x+dx*.8+13,y+dy*1.25+2);
        c.lineTo(x+dx*1.25+2,y+dy*.8+13);c.fill();
      }
    }
    grain(c,35000);
  }));
  const cream=surface(0xe4d7ba,plaster),jade=surface(0x365b55,plaster);
  const base=surface(0x66635b,plaster),brass=surface(0xd19c52);
  const dark=surface(0x3c281e),red=surface(0xcd3817,null,0x8b1f08);
  const warm=surface(0xffdd93,null,0xe58b32),glass=surface(0x344b49);
  const asphalt=surface(0x687374,plaster);
  asphalt.roughness=.32;
  shape(asphalt,5,-.14,0,32,.2,66);
  const lantern=new T.SphereGeometry(1,24,14);
  const tree=new T.IcosahedronGeometry(1,1);
  const leaves=[0x35573b,0x527649,0x768a50,0x274636].map(v=>surface(v));
  const shops=['廣　和　茶　莊','永　安　藥　行','西　關　餅　家','南　記　布　行'];
  const signs=shops.map(name=>surface(0xffffff,texture(c=>{
    c.fillStyle='#152e29';c.fillRect(0,0,512,512);
    c.strokeStyle='#d6a65a';c.lineWidth=4;c.strokeRect(8,23,496,466);
    c.fillStyle='#ffda87';c.font='bold 60px KaiTi,serif';
    c.textAlign='center';c.scale(1,4);c.fillText(name,256,84,440);
  }),0x211706));
  for(let k=-6;k<=6;k++){
    const z=k*4;
    shape(tile,-.15,-.085,z,4,.17,4);
    shape(base,1.86,-.08,z,.17,.16,4);
    shape(cream,-2.35,3.95,z,.5,8,4);
    shape(jade,-2.07,.36,z,.12,.72,4);
    shape(wood,-2,1.42,z,.18,2.84,3.36);
    shape(signs[(k+8)%4],-1.86,3.04,z,.18,.62,2.88);
    for(let j=-1.2;j<=1.21;j+=.8){
      shape(dark,-1.89,.57,z+j,.07,.85,.69);
      shape(wood,-1.84,.57,z+j,.05,.72,.55);
      shape(k%3===1?glass:warm,-1.89,1.91,z+j,.06,1.36,.68);
      for(let r=-1;r<=1;r++){
        shape(wood,-1.83,1.91,z+j+r*.16,.055,1.38,.032);
        shape(wood,-1.83,1.91+r*.41,z+j,.056,.034,.68);
      }
    }
    for(const side of [-1,1]){
      shape(brass,-1.79,1.11,z+side*.093,.07,.22,.035);
      shape(wood,-1.86,1.48,z+side*1.69,.24,2.96,.13);
    }
    if(k!==0)shape(cream,-.15,3.8,z,4,.26,4);
    else for(const s of [-1,1])shape(cream,-.15,3.8,s*(opening+2)/2,4,.26,2-opening);
    for(const side of [1,12]){
      const x=side===1?1.64:12;
      shape(cream,x,5.96,z,.42,4.18,4);
      shape(cream,x,4.02,z,.72,.24,4);
      shape(cream,x,7.95,z,.82,.32,4);
      shape(jade,x,6,z,.58,2.64,2.45);
      for(const j of [-.57,.57]){
        shape(glass,x,6,z+j,.62,2.28,.95);
        for(let l=-4;l<=4;l++)shape(jade,x,6+l*.23,z+j,.69,.08,1);
      }
    }
    shape(cream,12,1.88,z,.46,4,4);
    shape(wood,11.7,1.5,z,.32,3,3);
    shape(jade,11,3.26,z,2.2,.16,4).rotation.z=.13;
    if(k%2===0){
      shape(dark,8.4,2,z,.28,4,.34);
      for(let j=0;j<32;j++){
        shape(leaves[j%4],8.4+rand()*4-2,3.5+2.7*rand(),z+rand()*5-2.5,
          .6+rand(),.6+rand(),.7+rand(),tree).rotation.y=rand()*6;
      }
    }
  }
  for(const z of pillars){
    shape(cream,1.55,1.85,z,.43,3.7,.43);
    shape(base,1.55,.23,z,.57,.46,.57);
    shape(cream,1.55,.5,z,.62,.11,.62);
    shape(cream,1.55,3.32,z,.67,.18,.67);
    shape(cream,-.15,3.54,z,4,.32,.52);
    shape(cream,1.56,3.48,z,.47,.38,4);
    shape(dark,-1.03,3.19,z,.025,.64,.025);
    shape(red,-1.03,2.84,z,.32,.34,.32,lantern);
    for(const dy of [-.31,.31])shape(brass,-1.03,2.84+dy,z,.28,.065,.28);
    shape(red,-1.03,2.37,z,.035,.26,.035);
  }
  const ring=new T.TorusGeometry(1,.014,5,36);
  const rib=surface(0x72230f);
  const pot=new T.CylinderGeometry(.235,.17,.44,16),rim=new T.CylinderGeometry(.5,.5,1,16);
  for(const z of pillars){
    for(let i=-4;i<=4;i++){
      const radius=.323*Math.sqrt(1-(i*.2)**2);
      shape(rib,-1.03,2.84+.068*i,z,radius,radius,.34,ring).rotation.x=Math.PI/2;
    }
    for(let i=-3;i<=3;i++)shape(red,-1.03+.013*i,2.39,z,.009,.21+rand()*.08,.012);

    shape(jade,-1.52,.22,z,1,1,1,pot);
    shape(brass,-1.52,.405,z,.47,.025,.47,rim);
    for(let i=0;i<18;i++){
      const angle=i*2.4;
      const leaf=shape(leaves[i%4],-1.52+.125*Math.cos(angle),.54+rand()*.18,z+.125*Math.sin(angle),.064,.19+rand()*.18,.035,round);
      leaf.rotation.order='YXZ';
      leaf.rotation.y=-angle;
      leaf.rotation.z=-.38-rand()*.74;
    }
  }
  const border=surface(0xe2b96c,null,0x503610);
  for(const side of [-1,1]){
    shape(jade,-.15,.002,opening*side,3.93,.004,.12);
    shape(border,-.15,.006,opening*side,3.93,.005,.027);
  }
  const marker=surface(0xffffff,texture(c=>{
    c.fillStyle='#194d48';c.fillRect(0,0,512,512);
    c.strokeStyle='#f2d098';c.lineWidth=6;c.strokeRect(14,14,484,484);
    c.fillStyle='#ffdf9b';c.font='bold 116px KaiTi,serif';
    c.textAlign='center';c.fillText('試 雨',256,301);
  }),0x261d0a);
  shape(marker,-.15,.008,0,1.14,.012,1.14);
  const opposite=surface(0x384b48);
  for(let i=-6;i<=6;i++){
    for(const side of [-1,1]){
      shape(opposite,11.48,1.63,4*i+side*.76,.13,2.25,1.36);
      for(let j=0;j<6;j++)shape(wood,11.39,.68+j*.38,4*i+side*.76,.08,.046,1.36);
      if(side===1)shape(cream,10.3,1.6,4*i+side*2,.28,3.2,.28);
    }
  }
  for(const [mat,geos] of batches)for(const [geo,parts] of geos){
    const mesh=new T.InstancedMesh(geo,mat,parts.length);
    parts.forEach((part,i)=>{part.updateMatrix();mesh.setMatrixAt(i,part.matrix)});
    mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);
  }
  const roof=new T.Mesh(box,cream);
  roof.scale.set(4,.26,2*opening);
  roof.position.set(-.15,3.8,0);
  roof.castShadow=roof.receiveShadow=true;
  scene.add(roof);
  return roof;
}

