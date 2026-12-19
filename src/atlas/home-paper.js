/* 首页与地区资料共用行政底图；沿用原图坐标绘制山水、纸签和到访连线。 */
import { visit } from '../visit.js';
import { places } from '../route-links.js';
import { readTravel } from '../travel.js';
const ns = 'http://www.w3.org/2000/svg';
const mapAsset = 'assets/home-provincial-map.svg';
/* 纸图视角：缩放档位、围绕图面中心缩放，平移以省界 bbox 为基准夹取。 */
const ZOOM_LEVELS = [80, 100, 125, 150, 200, 250, 300, 350, 400];
const MAP_CENTER = [239, 181];
const PAN_PAD = 60;
// 与正式效果稿同一套 478 × 362 图上标注；港澳及窄屏下避让的中山采用引线标注。
const cities = [
  ['广州',237,176], ['韶关',251,44], ['深圳',272,196], ['珠海',241,216], ['汕头',447,153],
  ['佛山',202,177], ['江门',198,220], ['湛江',40,303], ['茂名',91,259], ['肇庆',148,145],
  ['惠州',291,159], ['梅州',390,71], ['汕尾',355,172], ['河源',322,121], ['阳江',135,241],
  ['清远',211,117], ['东莞',257,171], ['中山',236,206,230.7,203.2], ['潮州',450,118], ['揭阳',414,169],
  ['云浮',127,180], ['香港',290,231,279,216.5], ['澳门',230,241,240.9,224.5],
];
const stationCodes = ['440100', '445200', '441600'];
const offsets = [[0, 0]];
for (const radius of [6, 11, 17, 24, 34, 46]) {
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    offsets.push([radius * Math.cos(angle), radius * Math.sin(angle)]);
  }
}

function node(tag, attributes = {}) {
  const el = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
  return el;
}
function intersects(a, b, gap) {
  return a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap;
}

// 分区、界线和比例尺保留在原分组。山纹单独裁进原图 23 个行政区。
function decorate(svg) {
  const rim = svg.querySelector('#hpm-province-rim');
  const surfaces = () => [...rim.children].map(use => use.cloneNode(true));
  const defs = node('defs');
  const clip = node('clipPath', { id:'hpm-land' });
  const outline = [...svg.querySelectorAll('defs path[id^=hpm-c]')].map(path => path.getAttribute('d')).join(' ');
  clip.append(node('path', { d:outline, 'clip-rule':'evenodd' }));
  defs.append(clip);
  svg.append(defs);
  for (const [name, offset, fill, stroke] of [['n-base','1 3.7','#6d8871','#81683a'], ['n-gilt','.4 2','#c2a261','#be8c4a']]) {
    const edge = node('g', { class:name, transform:'translate('+offset+')', fill, stroke, 'stroke-linejoin':'round' });
    edge.append(...surfaces());
    rim.before(edge);
  }
  const borders = svg.querySelector('#hpm-prefecture-borders');
  borders.before(node('image', {href:'assets/journey-map/mountains.svg', width:478, height:362, 'clip-path':'url(#hpm-land)'}));
  const gold = node('g', { fill:'none', stroke:'#ffe7a7', 'stroke-width':.58, 'stroke-linejoin':'round' });
  gold.append(...surfaces());
  borders.after(gold);
  const captions = svg.querySelector('#hpm-labels');
  captions.before(node('image', {href:'assets/journey-map/boat.svg', x:263, y:243, width:96, height:53}));
  const locations = [[201,199],[346,117],[422,135],[282,264]];
  [...captions.children].forEach((text,i) => {
    text.setAttribute('x',locations[i][0]);
    text.setAttribute('y',locations[i][1]);
  });
}

function travelLayer(anchors) {
  const history = readTravel();
  const points = new Map(Object.values(places).map(s => [s.key, anchors[stationCodes.indexOf(s.code)]]));
  const bends = {'gz-hy':[256,102], 'cs-gz':[298,119], 'cs-hy':[379,96]};
  const legs = new Map();
  // 同两地往返只保留最后一次的方向，最近一段绘在最上层。
  for (let i = 1; i < history.length; i++) {
    const from = history[i-1], to = history[i], key = [from, to].sort().join('-');
    legs.set(key, {a:points.get(from), b:points.get(to), bend:bends[key], i});
  }
  const layer = node('g', {class:'n-trail', 'aria-hidden':'true'});
  for (const {a,b,bend:[cx,cy],i} of [...legs.values()].sort((u,v) => u.i-v.i)) {
    const leg = node('g', {class:i === history.length-1 ? 'latest' : 'past'});
    const d = 'M'+a.x+' '+a.y+' Q'+cx+' '+cy+' '+b.x+' '+b.y;
    const x = (a.x+2*cx+b.x)/4, y = (a.y+2*cy+b.y)/4;
    const angle = Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
    leg.append(node('path',{d,class:'edge'}),node('path',{d,class:'thread'}),
      node('path',{d:'M-4-4 5 0-4 4-2 0Z',class:'direction',transform:'translate('+x+' '+y+') rotate('+angle+')'}));
    layer.append(leg);
  }
  return layer;
}

export function mountHomePaper(stage, onFailure) {
  const section = stage.closest('.immersive-home');
  const actions = [...section.querySelectorAll('[data-map-action]')];
  const zoomOutput = section.querySelector('#atlas-zoom');
  const status = section.querySelector('#atlas-status');
  const abort = new AbortController();
  let observer;
  const view = visit().map;
  let zoom = view?.zoom ?? 100;
  let pan = { x:view?.x ?? 0, y:view?.y ?? 0 };
  let contentBox = null;
  let visibleBox = null;
  let frame = 0;
  const dispose = () => {
    abort.abort(); observer?.disconnect();
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
  };
  actions.forEach(button => { button.disabled = true; });

  fetch(new URL(mapAsset, document.baseURI), { signal: abort.signal }).then(async response => {
    if (!response.ok) throw new Error('纸图资源加载失败');
    const source = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
    if (!stage.isConnected || abort.signal.aborted) return;
    const svg = document.importNode(source.documentElement, true);
    const stationDots = [...svg.querySelectorAll('#hpm-stations circle')].filter((_, i) => i % 2 === 1);
    if (svg.namespaceURI !== ns || svg.localName !== 'svg' || source.querySelector('parsererror') ||
        !svg.querySelector('#hpm-zones') || !svg.querySelector('#hpm-province-rim') ||
        !svg.querySelector('#hpm-prefecture-borders') || !svg.querySelector('#hpm-scalebar') ||
        stationDots.length !== stationCodes.length - 1) throw new Error('纸图资源结构无效');
    const stationAnchors = stationDots.map(dot => new DOMPoint(+dot.getAttribute('cx'), +dot.getAttribute('cy')));
    // 底图只印了广州和普宁；河源和平县位于市区北侧，沿用本图坐标系。
    stationAnchors.push(new DOMPoint(315, 90));
    // 用原有可交互选站按钮替换源图静态圆点，避免叠画。
    svg.querySelector('#hpm-stations').remove();
    svg.setAttribute('class', 'home-paper-map');
    svg.setAttribute('aria-label', '粤港澳文化地图，含广东21市、香港与澳门');
    svg.removeAttribute('aria-labelledby');
    svg.setAttribute('aria-describedby', 'hpm-desc');
    svg.querySelector('#hpm-desc').textContent='广东 21 市与香港、澳门。可从广州、潮汕普宁和河源和平三处出发。';
    decorate(svg);
    const terrain = node('g', { class:'home-paper-terrain' });
    [...svg.querySelectorAll(':scope > g, :scope > image')].forEach(layer => terrain.append(layer));
    terrain.append(travelLayer(stationAnchors));
    const labelLayer = node('g', { class: 'home-paper-labels', 'aria-hidden': 'true' });
    const labels = cities.map(([name, x, y, ax, ay]) => {
      const anchor = new DOMPoint(x, y);
      const link = ax === undefined ? null : node('line', { 'vector-effect': 'non-scaling-stroke', 'data-city-leader': name });
      const text = node('text', { 'data-city': name });
      text.textContent = name;
      if (link) labelLayer.append(link);
      labelLayer.append(text);
      return { anchor, origin: link ? new DOMPoint(ax, ay) : null, link, text };
    });
    svg.append(terrain, labelLayer);
    stage.prepend(svg);
    contentBox = svg.querySelector('#hpm-province-rim').getBBox();
    if (!contentBox.width || !contentBox.height) contentBox = terrain.getBBox();
    measureVisible();
    const cultureLabels = [...terrain.querySelectorAll('#hpm-labels text')];
    const markerParts = [...stage.querySelectorAll('.n-mark-label, .n-pin-dot')];
    const compass = section.querySelector('.n-compass');
    // 地图放大时保留原比例尺长度，靠近缩放工具时只调整注记位置。
    const scaleBar = svg.querySelector('#hpm-scalebar');
    const tools = section.querySelector('.n-tools');

    function layout() {
      if (!stage.isConnected || abort.signal.aborted) return;
      const mapMatrix = terrain.getScreenCTM();
      const rootMatrix = svg.getScreenCTM();
      if (!mapMatrix || !rootMatrix?.a) return;
      const inverse = rootMatrix.inverse();
      const rect = stage.getBoundingClientRect();
      const points = Object.fromEntries(stationAnchors.map((anchor, i) => {
        const p = anchor.matrixTransform(mapMatrix);
        return [stationCodes[i], [p.x - rect.left, p.y - rect.top]];
      }));
      section.classList.toggle('map-shifted', zoom > 110 || Math.abs(pan.x) > 24 || Math.abs(pan.y) > 24);
      stage.dispatchEvent(new CustomEvent('atlas:layout', { detail: { points, width:478*rootMatrix.a } }));
      scaleBar.style.transform = 'translate(-40px,-18px)';
      const bar = scaleBar.getBoundingClientRect(), controls=tools.getBoundingClientRect();
      if(intersects(bar,controls,8)){
        const shift = (bar.bottom-controls.top+12)/mapMatrix.a;
        scaleBar.style.transform = 'translate(-40px,'+(-18-shift)+'px)';
      }
      const occupied = [...cultureLabels, compass, scaleBar, ...section.querySelectorAll('.map-stamps,.n-tools')]
        .map(el => el.getBoundingClientRect()).filter(box => box.width && box.height);
      occupied.push(...markerParts.map(el => el.getBoundingClientRect()).filter(box => box.width && box.height));
      const scale = rootMatrix.a;
      // 窄屏保持可读，不把桌面字跟随图面缩小到 5px。
      const size = Math.max(9, Math.min(16, 7.65 * scale));
      labelLayer.style.setProperty('--paper-label-size', (size / scale) + 'px');
      for (const { anchor, origin, link, text } of labels) {
        const p = anchor.matrixTransform(mapMatrix);
        // 高倍率或平移后隐藏舞台外的地名，避免边缘出现无主标签。
        const visible = p.x >= rect.left && p.x <= rect.right && p.y >= rect.top && p.y <= rect.bottom;
        text.style.display = visible ? '' : 'none';
        if (!visible) {
          if (link) link.style.display = 'none';
          continue;
        }
        const base = p.matrixTransform(inverse);
        text.setAttribute('x', base.x);
        text.setAttribute('y', base.y);
        const box = text.getBoundingClientRect();
        const [dx, dy] = offsets.find(([x, y]) => {
          const candidate = { left: box.left + x, top: box.top + y, right: box.right + x, bottom: box.bottom + y };
          return candidate.left >= 5 && candidate.right <= document.documentElement.clientWidth - 5 &&
            candidate.top >= rect.top && candidate.bottom <= rect.bottom &&
            occupied.every(other => !intersects(candidate, other, 2));
        }) || offsets[0];
        const x = base.x + dx / scale, y = base.y + dy / scale;
        text.setAttribute('x', x);
        text.setAttribute('y', y);
        occupied.push(text.getBoundingClientRect());
        if (link) {
          const start = origin.matrixTransform(mapMatrix).matrixTransform(inverse);
          link.style.display = text.textContent === '中山' && !matchMedia('(max-width:700px)').matches ? 'none' : '';
          link.setAttribute('x1', start.x.toFixed(3).replace(/\.?0+$/, ''));
          link.setAttribute('y1', start.y.toFixed(3).replace(/\.?0+$/, ''));
          link.setAttribute('x2', x);
          link.setAttribute('y2', y - 2);
        }
      }
    }

    /* 舞台比 viewBox 宽，平移边界按 SVG 视口反算到图面坐标，不用 478×362 近似。 */
    function measureVisible() {
      // 只改变取景范围。地图、比例尺、站点和轨迹始终共用等比变换。
      const {width, height} = stage.getBoundingClientRect();
      if (!width || !height) return;
      const portrait = width < height || width <= 700 && height > 450;
      const short = height <= 450;
      const ratio = portrait ? .92 : width <= 1150 ? .70 : .65;
      const mapWidth = Math.min(ratio*width, (short ? .79 : .87)*height*478/362);
      const w = width*478/mapWidth, h = height*478/mapWidth;
      const x = 239 - w*(portrait ? .495 : .54);
      const y = 181 - h*(portrait ? .465 : .47);
      svg.setAttribute('viewBox', [x,y,w,h].join(' '));
      const matrix = svg.getScreenCTM();
      if (!matrix?.a) return;
      const rect = stage.getBoundingClientRect();
      const inverse = matrix.inverse();
      const a = new DOMPoint(rect.left, rect.top).matrixTransform(inverse);
      const b = new DOMPoint(rect.right, rect.bottom).matrixTransform(inverse);
      visibleBox = {
        minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x),
        minY: Math.min(a.y, b.y), maxY: Math.max(a.y, b.y)
      };
    }
    function clampPan() {
      if (!contentBox) return;
      const area = visibleBox || { minX: 0, maxX: 478, minY: 0, maxY: 362 };
      const z = zoom / 100;
      const width = contentBox.width * z;
      const height = contentBox.height * z;
      const left = MAP_CENTER[0] + (contentBox.x - MAP_CENTER[0]) * z;
      const top = MAP_CENTER[1] + (contentBox.y - MAP_CENTER[1]) * z;
      // 内容小于视口时整块留在视口内；大于视口时最多露 PAN_PAD 的空白，保证各处都拖得到。
      const range = (base, size, min, max) => size <= max - min - 2 * PAN_PAD
        ? [min + PAN_PAD - base, max - PAN_PAD - base - size]
        : [max - PAN_PAD - base - size, min + PAN_PAD - base];
      const [minX, maxX] = range(left, width, area.minX, area.maxX);
      const [minY, maxY] = range(top, height, area.minY, area.maxY);
      pan.x = Math.min(maxX, Math.max(minX, pan.x));
      pan.y = Math.min(maxY, Math.max(minY, pan.y));
    }
    function applyTransform() {
      // 只在离开地图时读取快照，不在拖动或滚轮每一帧写历史记录。
      stage.paperView = {zoom, x:pan.x, y:pan.y};
      terrain.setAttribute('transform', 'translate(' + pan.x.toFixed(2) + ' ' + pan.y.toFixed(2) + ') translate(' +
        MAP_CENTER[0] + ' ' + MAP_CENTER[1] + ') scale(' + zoom / 100 + ') translate(-' + MAP_CENTER[0] + ' -' + MAP_CENTER[1] + ')');
    }
    function syncControls() {
      const percent = Math.round(zoom);
      zoomOutput.textContent = percent + '%';
      status.textContent = '纸本地图，缩放 ' + percent + '%';
      for (const button of actions) {
        const action = button.dataset.mapAction;
        button.disabled = (action === 'zoom-in' && zoom >= ZOOM_LEVELS[ZOOM_LEVELS.length - 1]) ||
          (action === 'zoom-out' && zoom <= ZOOM_LEVELS[0]);
      }
    }
    function update() {
      // 比例尺与几何一同缩放、平移；文字保持正向。
      clampPan();
      applyTransform();
      layout();
      syncControls();
    }
    for (const button of actions) {
      button.onclick = () => {
        switch (button.dataset.mapAction) {
          case 'zoom-in': {
            const next = ZOOM_LEVELS.find(value => value > zoom);
            if (next) zoom = next;
            break;
          }
          case 'zoom-out': {
            const previous = [...ZOOM_LEVELS].reverse().find(value => value < zoom);
            if (previous) zoom = previous;
            break;
          }
          case 'reset': zoom = 100; pan = { x: 0, y: 0 }; break;
        }
        update();
      };
    }
    // 指针拖拽平移：位移按根 SVG 比例换算成图上单位。拖动期间只更新 transform，
    // 地名与站签统一在下一帧重排，避免高倍率下反复测量整张图。
    let drag = null;
    const endDrag = event => {
      if (!drag || (event && event.pointerId !== drag.id)) return;
      const id = drag.id;
      drag = null;
      if (svg.hasPointerCapture?.(id)) svg.releasePointerCapture(id);
      svg.classList.remove('is-panning');
      layout();
    };
    svg.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y };
      svg.setPointerCapture?.(event.pointerId);
      svg.classList.add('is-panning');
      event.preventDefault();
    }, { signal: abort.signal });
    svg.addEventListener('pointermove', event => {
      if (!drag || event.pointerId !== drag.id) return;
      const matrix = svg.getScreenCTM();
      if (!matrix?.a) return;
      pan.x = drag.panX + (event.clientX - drag.x) / matrix.a;
      pan.y = drag.panY + (event.clientY - drag.y) / matrix.a;
      clampPan();
      applyTransform();
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; layout(); });
    }, { signal: abort.signal });
    svg.addEventListener('pointerup', endDrag, { signal: abort.signal });
    svg.addEventListener('pointercancel', endDrag, { signal: abort.signal });
    svg.addEventListener('lostpointercapture', endDrag, { signal: abort.signal });
    // 滚轮缩放：锚定鼠标所在图面位置，缩放与位移一起夹取；布局重排仍走 rAF。
    svg.addEventListener('wheel', event => {
      event.preventDefault();
      const matrix = svg.getScreenCTM();
      if (!matrix?.a) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1;
      const next = Math.min(ZOOM_LEVELS[ZOOM_LEVELS.length - 1],
        Math.max(ZOOM_LEVELS[0], zoom * Math.exp(-event.deltaY * unit * 0.0015)));
      if (next === zoom) return;
      const ratio = next / zoom;
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      zoom = next;
      pan.x = point.x - MAP_CENTER[0] - ratio * (point.x - MAP_CENTER[0] - pan.x);
      pan.y = point.y - MAP_CENTER[1] - ratio * (point.y - MAP_CENTER[1] - pan.y);
      clampPan();
      applyTransform();
      syncControls();
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; layout(); });
    }, { signal: abort.signal, passive: false });
    update();
    observer = new ResizeObserver(() => { measureVisible(); update(); });
    observer.observe(stage);
    document.fonts?.ready.then(() => { measureVisible(); layout(); });
  }).catch(() => {
    if (stage.isConnected && !abort.signal.aborted) onFailure();
  });
  return { disconnect: dispose };
}
