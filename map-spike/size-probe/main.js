/* 体积探针：按 spike-b1 的真实 API 面（WebGPURenderer + 挤出 + 节点材质 + 拾取 + 灯光）
   走一次真实 Vite 生产构建，测「Three.js 打包进产物」的实得体积（不引 CDN）。 */
import * as THREE from 'three/webgpu';

const canvas = document.getElementById('c');
const renderer = new THREE.WebGPURenderer({ canvas, antialias: true });
await renderer.init();
renderer.setSize(1120, 700, false);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#fbf7f0');
const camera = new THREE.PerspectiveCamera(34, 1.6, 0.5, 900);
camera.position.set(0, 80, 60);
camera.lookAt(0, 0, 0);
camera.updateMatrixWorld();

scene.add(new THREE.HemisphereLight(0xffffff, 0x9c8f76, 1.15));
const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(38, 72, 46); scene.add(key);

const shape = new THREE.Shape();
shape.moveTo(0, 0); shape.lineTo(40, 0); shape.lineTo(40, 30); shape.lineTo(0, 30); shape.closePath();
const geo = new THREE.ExtrudeGeometry(shape, { depth: 3, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.08, bevelSegments: 1 });
geo.rotateX(-Math.PI / 2);
const mat = new THREE.MeshStandardNodeMaterial({ color: new THREE.Color('#F2994A'), roughness: 0.92, metalness: 0, flatShading: true });
const mesh = new THREE.Mesh(geo, [mat, mat]);
mesh.userData.name = '广州';
scene.add(mesh);

const lines = new THREE.BufferGeometry();
lines.setAttribute('position', new THREE.Float32BufferAttribute([0,0,0, 1,1,1], 3));
scene.add(new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: 0xffffff })));
scene.add(new THREE.Mesh(new THREE.BoxGeometry(60, 2, 40), new THREE.MeshStandardNodeMaterial({ color: 0xe6d9bf })));

const raycaster = new THREE.Raycaster();
raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
raycaster.intersectObject(mesh, false);

renderer.setAnimationLoop(() => renderer.render(scene, camera));
