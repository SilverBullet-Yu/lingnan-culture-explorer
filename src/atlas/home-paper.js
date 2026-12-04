/* 首页沿用「探索地区」图版；此模块只补充地名、选站锚点及纸图视角。 */
const ns = 'http://www.w3.org/2000/svg';
const mapAsset = 'assets/home-provincial-map.svg';
// 与正式效果稿同一套 478 × 362 图上标注；港澳及窄屏下避让的中山采用引线标注。
const cities = [
  ['广州',237,176], ['韶关',251,44], ['深圳',272,196], ['珠海',241,216], ['汕头',447,153],
  ['佛山',202,177], ['江门',198,220], ['湛江',40,303], ['茂名',91,259], ['肇庆',148,145],
  ['惠州',291,159], ['梅州',390,71], ['汕尾',355,172], ['河源',322,121], ['阳江',135,241],
  ['清远',211,117], ['东莞',257,171], ['中山',236,206,230.7,203.2], ['潮州',450,118], ['揭阳',414,169],
  ['云浮',127,180], ['香港',290,231,279,216.5], ['澳门',230,241,240.9,224.5],
];
const stationCodes = ['440100', '445200'];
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

export function mountHomePaper(stage, onFailure) {
  const section = stage.closest('.immersive-home');
  const actions = [...section.querySelectorAll('[data-map-action]')];
  const zoomOutput = section.querySelector('#atlas-zoom');
  const status = section.querySelector('#atlas-status');
  const abort = new AbortController();
  let observer;
  let zoom = 100;
  let angle = 0;
  const dispose = () => { abort.abort(); observer?.disconnect(); };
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
        stationDots.length !== stationCodes.length) throw new Error('纸图资源结构无效');
    const stationAnchors = stationDots.map(dot => new DOMPoint(+dot.getAttribute('cx'), +dot.getAttribute('cy')));
    // 用原有可交互选站按钮替换源图静态圆点，避免叠画。
    svg.querySelector('#hpm-stations').remove();
    svg.setAttribute('class', 'home-paper-map');
    svg.setAttribute('aria-label', '粤港澳文化地图，含广东21市、香港与澳门');
    svg.removeAttribute('aria-labelledby');
    svg.setAttribute('aria-describedby', 'hpm-desc');
    const terrain = node('g');
    [...svg.querySelectorAll(':scope > g')].forEach(layer => terrain.append(layer));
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
    const cultureLabels = [...terrain.querySelectorAll('#hpm-labels text')];
    const markerParts = [...stage.querySelectorAll('.n-mark-label, .n-pin-dot')];
    const compass = section.querySelector('.n-compass');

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
      stage.dispatchEvent(new CustomEvent('atlas:layout', { detail: { points, labels: cultureLabels, north: angle } }));
      const occupied = [...cultureLabels, compass].filter(Boolean).map(el => el.getBoundingClientRect())
        .filter(box => box.width && box.height);
      if (!matchMedia('(max-width:700px)').matches) {
        // 现有 atlas:layout 监听器在窄屏已经处理标签和圆点避让；桌面只需移动站签。
        for (const tag of markerParts.filter(el => el.classList.contains('n-mark-label'))) {
          tag.style.removeProperty('--paper-tag-offset');
          const { left, top, right, bottom, width } = tag.getBoundingClientRect();
          if (!width) continue;
          const [dx, dy] = [[0, 0], [-20, 0], [20, 0], [-28, -7], [28, -7], [0, -18]].find(([x, y]) => {
            const box = { left: left + x, top: top + y, right: right + x, bottom: bottom + y };
            return occupied.every(other => !intersects(box, other, 2));
          }) || [0, 0];
          tag.style.setProperty('--paper-tag-offset', dx + 'px ' + dy + 'px');
          occupied.push(tag.getBoundingClientRect());
        }
      }
      occupied.push(...markerParts.map(el => el.getBoundingClientRect()).filter(box => box.width && box.height));
      const scale = rootMatrix.a;
      // 窄屏保持可读，不把桌面字跟随图面缩小到 5px。
      const size = Math.max(9, Math.min(15, 7 * scale));
      labelLayer.style.setProperty('--paper-label-size', (size / scale) + 'px');
      for (const { anchor, origin, link, text } of labels) {
        const p = anchor.matrixTransform(mapMatrix);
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
          link.style.display=text.textContent==='中山'&&!matchMedia('(max-width:700px)').matches?'none':'';
          link.setAttribute('x1', start.x.toFixed(3).replace(/\.?0+$/, ''));
          link.setAttribute('y1', start.y.toFixed(3).replace(/\.?0+$/, ''));
          link.setAttribute('x2', x);
          link.setAttribute('y2', y - 2);
        }
      }
    }

    function update() {
      // SVG 以原图中心缩放和旋转；比例尺与几何一同变化，文字保持正向。
      terrain.setAttribute('transform', 'translate(239 181) rotate(' + angle + ') scale(' + zoom / 100 + ') translate(-239 -181)');
      layout();
      zoomOutput.textContent = zoom + '%';
      status.textContent = '纸本地图，缩放 ' + zoom + '%，旋转 ' + angle + '°';
      for (const button of actions) {
        const action = button.dataset.mapAction;
        button.disabled = (action === 'zoom-in' && zoom === 130) || (action === 'zoom-out' && zoom === 80) ||
          (action === 'rotate-left' && angle === -16) || (action === 'rotate-right' && angle === 16);
      }
    }
    for (const button of actions) {
      button.onclick = () => {
        switch (button.dataset.mapAction) {
          case 'zoom-in': zoom = Math.min(130, zoom + 10); break;
          case 'zoom-out': zoom = Math.max(80, zoom - 10); break;
          case 'rotate-left': angle = Math.max(-16, angle - 8); break;
          case 'rotate-right': angle = Math.min(16, angle + 8); break;
          case 'reset': zoom = 100; angle = 0; break;
        }
        update();
      };
    }
    update();
    observer = new ResizeObserver(layout);
    observer.observe(stage);
    document.fonts?.ready.then(layout);
  }).catch(() => {
    if (stage.isConnected && !abort.signal.aborted) onFailure();
  });
  return { disconnect: dispose };
}
