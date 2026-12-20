import {Raycaster,Vector3} from 'three';

// 在完整态记录三角面。拆解只改变三维节点，不改变正投影和尺寸。
function geometry(meshes){
  const vertex=new Vector3(),parts=new Map();
  for(const mesh of meshes){
    const id=mesh.userData.part;
    if(!parts.has(id))parts.set(id,{id,lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],faces:[]});
    const part=parts.get(id);
    const {index,attributes:{position}}=mesh.geometry;
    const count=index?index.count:position.count;
    const faces=new Float32Array(count*3);
    for(let i=0;i<count;i++){
      vertex.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);
      vertex.toArray(faces,3*i);
      for(let j=0;j<3;j++){
        part.lo[j]=Math.min(part.lo[j],faces[3*i+j]);
        part.hi[j]=Math.max(part.hi[j],faces[3*i+j]);
      }
    }
    part.faces.push(faces);
  }
  return Array.from(parts.values());
}

// 正视、右视、俯视及局部轴测共用深度缓冲，遮挡处只能选到可见表面。
const views=[
  (x,y,z)=>[x,-y,z],
  (x,y,z)=>[-z,-y,x],
  (x,y,z)=>[x,z,y],
  (x,y,z)=>[.8*x-.6*z,.3*x-.866*y+.4*z,.52*x+.5*y+.693*z]
];
function project(parts,view,w,h){
  const transform=views[view];
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  const batches=[];
  parts.forEach((part,id)=>{
    for(const coords of part.faces){
      const points=new Float32Array(coords.length);
      for(let j=0;j<coords.length;j+=3){
        const p=transform(coords[j],coords[j+1],coords[j+2]);
        points.set(p,j);
        left=Math.min(left,p[0]);right=Math.max(right,p[0]);
        top=Math.min(top,p[1]);bottom=Math.max(bottom,p[1]);
      }
      batches.push([id+1,points]);
    }
  });
  const scale=Math.min((w-8)/(right-left),(h-8)/(bottom-top));
  const dx=(w-(right+left)*scale)/2,dy=(h-(bottom+top)*scale)/2;
  const depth=new Float32Array(w*h).fill(-Infinity),ids=new Uint8Array(w*h),tone=new Uint8Array(w*h);
  for(const [id,p] of batches){
    for(let j=0;j<p.length;j+=3){
      p[j]=dx+p[j]*scale;p[j+1]=dy+p[j+1]*scale;
    }
    for(let j=0;j<p.length;j+=9){
      const ax=p[j],ay=p[j+1],az=p[j+2],bx=p[j+3],by=p[j+4],bz=p[j+5],cx=p[j+6],cy=p[j+7],cz=p[j+8];
      const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
      if(Math.abs(det)<.001)continue;
      const x0=Math.ceil(Math.min(ax,bx,cx)),x1=Math.max(ax,bx,cx);
      const y0=Math.ceil(Math.min(ay,by,cy)),y1=Math.max(ay,by,cy);
      const shade=Math.min(32,Math.round(13*scale*Math.hypot((bz-az)*(cy-ay)-(cz-az)*(by-ay),(cz-az)*(bx-ax)-(bz-az)*(cx-ax))/Math.abs(det)));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const u=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/det;
        const v=((y-ay)*(bx-ax)-(x-ax)*(by-ay))/det;
        if(u<0||v<0||u+v>1)continue;
        const z=az+u*(bz-az)+v*(cz-az),k=y*w+x;
        if(z>depth[k]){depth[k]=z;ids[k]=id;tone[k]=shade}
      }
    }
  }
  const edges=new Uint8Array(w*h);
  for(let k=w;k<ids.length-w;k++){
    if(!ids[k])continue;
    for(const n of [k-1,k+1,k-w,k+w]){
      if(ids[n]!==ids[k]||Math.abs(depth[n]-depth[k])>Math.max(.012,1.7/scale)||Math.abs(tone[n]-tone[k])>9){edges[k]=1;break}
    }
  }
  return {extentX:100*(right-left)*scale/w,extentY:100*(bottom-top)*scale/h,width:right-left,height:bottom-top,hit:(x,y)=>parts[ids[Math.floor(y*h)*w+Math.floor(x*w)]-1]?.id,
    paint(canvas,active){
      canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d'),image=ctx.createImageData(w,h);
      const normal=[229,237,233],selected=[246,171,113],ink=[27,67,77],accent=[159,50,19];
      for(let i=0;i<ids.length;i++){
        if(!ids[i])continue;
        const on=parts[ids[i]-1].id===active;
        const color=edges[i]?(on?accent:ink):(on?selected:normal);
        for(let c=0;c<3;c++)image.data[4*i+c]=color[c]-tone[i];
        image.data[4*i+3]=255;
      }
      ctx.putImageData(image,0,0);
    }};
}

export function connect(api,canvas,hall,choose){
  const meshes=[],original=new Map(),highlights=new Map();
  const groups=['platform','wall','columns','gable','roof'];
  api.roots.forEach((root,index)=>{
    root.updateWorldMatrix(true,true);
    root.traverse(mesh=>{
      if(!mesh.isMesh)return;
      if(hall)mesh.userData.part=index===1 && /门|入口|匾|石鼓/.test(mesh.name)?'gate':groups[index];
      meshes.push(mesh);original.set(mesh,mesh.material);
      if(!highlights.has(mesh.material)){
        const mat=mesh.material.clone();
        mat.color.setHex(0xe27830);mat.emissive.setHex(0x7e2b08);
        highlights.set(mesh.material,mat);
      }
    });
  });
  const parts=geometry(meshes);
  const ray=new Raycaster();
  let start;
  canvas.addEventListener('pointerdown',e=>{
    start=e.isPrimary&&e.button===0?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
  },true);
  canvas.addEventListener('pointermove',e=>{
    if(start && Math.hypot(start.x-e.clientX,start.y-e.clientY)>5)start=null;
  },true);
  canvas.addEventListener('pointerup',e=>{
    if(!start||e.pointerId!==start.id)return;
    start=null;
    const b=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},api.camera);
    const hit=ray.intersectObjects(meshes,false)[0];
    if(hit)choose(hit.object.userData.part);
  },true);
  let plans;
  return {parts,select(id){
    for(const m of meshes)m.material=m.userData.part===id?highlights.get(original.get(m)):original.get(m);
    api.paint();
  },plans(){return plans??=[0,1,2].map(index=>project(parts,index,840,460))},
  detail(id){return project(id?parts.filter(p=>p.id===id):parts,3,620,330)}};
}
