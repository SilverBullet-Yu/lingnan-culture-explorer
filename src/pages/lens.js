import './lens.css';

// 原图归一化坐标。线索和缩放只属于本次观察，不读写学习记录。
const guides = {
  gz: ['西关 · 恩宁路', '教学情境示意', [
    [.36,.56,'看柱子','沿着柱子往远处看，店门和街面分别在哪一侧？'],
    [.58,.27,'看檐下','抬头看柱子顶端，哪段路在楼板下面？']
  ]],
  cs: ['普宁 · 英歌上场前', '教学情境示意', [
    [.29,.55,'看队员','看看前面两人的动作，再看看远处的队员。'],
    [.57,.49,'看队伍','谁站得更近？怎样从这张示意图里看出来？']
  ]],
  hy: ['和平县 · 墩头村', '教学情境示意', [
    [.27,.48,'看布匹','挂起的布颜色一样深吗？留意布面上的明暗。'],
    [.18,.87,'看染缸','观察缸边的湿布和晒架上的布。还要知道什么，才能解释色差？']
  ]],
  0: ['恩宁路骑楼', '街段实拍，非特定门牌 · 新华网李清摄 · 仅内部预览', [
    [.39,.72,'看柱列','顺着街边一根根柱子往里看，店门在柱子哪一侧？'],
    [.51,.57,'看楼板','抬头看看店铺上方，楼板延伸到哪里？具体门牌看教学模型。']
  ]],
  1: ['陈家祠正门厅', '陈家祠实拍 · Shujianyang 摄 · CC BY-SA 4.0', [
    [.5,.85,'看台阶','从台阶正中往上看，正对着它的是什么？'],
    [.5,.64,'看门洞','门洞两旁的石柱和入口在同一条路上吗？']
  ]],
  2: ['角色与装备', '泥沟乡英歌表演者 · 深圳民俗摄影学会', [
    [.45,.32,'看脸谱','先看眉眼的线条，再看脸上的色块和头饰。'],
    [.13,.21,'看上方的手','从手腕沿着手指往外看，手心里握着什么？'],
    [.21,.65,'看下方的手','换一只手看看，和刚才那只手里的物件有什么相同之处？']
  ]],
  3: ['声音与协作', '普宁英歌表演 · 普宁市人民政府门户网站', [
    [.43,.63,'看前后排','比较相邻两人的脚步和距离。照片能告诉你谁先迈步吗？'],
    [.63,.32,'看举槌','找两位举槌的队员。想知道鼓点快慢，还要找什么资料？']
  ]],
  4: ['排练与传承', '英歌练习场景参考图 · 非特定传承人记录', [
    [.31,.53,'看持槌姿势','对照两位队员的握槌姿势。初学者可以先模仿什么？'],
    [.39,.34,'看鼓和队员','这张图只供练习观察。怎样配合鼓点，还要读排练资料。']
  ]]
};
const levels = [1.5, 2, 2.5, 3];
const clamp = (v, min, max) => Math.max(min, Math.min(v, max));

// 贴边的照片有留白，街景有裁切。由实际绘制区域反推落点，忽略留白。
function imagePoint(image, event) {
  const { left, top, width, height } = image.getBoundingClientRect();
  const { objectFit, objectPosition } = getComputedStyle(image);
  const [ax, ay] = objectPosition.split(' ');
  const offset = (free, pos) => pos.endsWith('%') ? free * parseFloat(pos) / 100 : parseFloat(pos);
  const sx = width / image.naturalWidth, sy = height / image.naturalHeight;
  const scale = objectFit === 'cover' ? Math.max(sx, sy) : Math.min(sx, sy);
  const w = objectFit === 'fill' ? width : scale * image.naturalWidth;
  const h = objectFit === 'fill' ? height : scale * image.naturalHeight;
  const x = (event.clientX - left - offset(width - w, ax)) / w;
  const y = (event.clientY - top - offset(height - h, ay)) / h;
  if (x >= 0 && x <= 1 && y >= 0 && y <= 1) return [x, y];
}

function openLens(root, image, trigger, [x, y], onClose) {
  const [label, credit, points] = guides[image.dataset.lens];
  const dialog = document.createElement('dialog');
  dialog.className = 'ln-lens';
  dialog.innerHTML = `
    <div class="ln-stage">
      <img class="ln-photo" alt="">
      <div class="ln-title">
        <button type="button" class="journey-slip" autofocus><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>回到全景</button>
        <b></b>
      </div>
      <span class="ln-credit">${credit}</span>
    </div>
    <div class="ln-bar">
      <div class="ln-mini" aria-hidden="true"><img alt=""><i></i></div>
      <div class="ln-guide">
        <div class="ln-idle"><strong></strong><small></small></div>
        <div id="ln-clue" hidden>
          <div>${points.map(([, , name]) => '<button type="button">' + name + '</button>').join('')}</div>
          <p aria-live="polite"></p>
        </div>
      </div>
      <div class="ln-tools">
        <div class="ln-scale">
          <button type="button" aria-label="缩小">&minus;</button><output></output><button type="button" aria-label="放大">+</button>
        </div>
        <button type="button" class="ln-hint" aria-controls="ln-clue" aria-expanded="false">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/></svg><span>看线索</span>
        </button>
      </div>
    </div>`;
  const find = selector => dialog.querySelector(selector);
  const stage = find('.ln-stage'), photo = find('.ln-photo'), mini = find('.ln-mini'), box = find('.ln-mini i');
  const clue = find('#ln-clue'), hint = find('.ln-hint'), output = find('output');
  const targets = [...clue.querySelectorAll('button')];
  const [less, more] = dialog.querySelectorAll('.ln-scale button');
  const { naturalWidth, naturalHeight } = image;
  photo.src = find('.ln-mini img').src = image.currentSrc || image.src;
  photo.alt = image.alt;
  let step = 1, w, h, vw, vh, drag;
  let original;
  const fromOriginal = trigger?.hasAttribute('data-lens-original');
  const title = find('.ln-title b');
  function showOriginal(show) {
    original = show;
    dialog.classList.toggle('ln-original', show);
    title.innerHTML = label + '<i> / </i>' + (show ? '完整原图' : '局部观察');
    dialog.setAttribute('aria-label', title.textContent);
    find('.ln-idle strong').textContent = show ? '点图放大，查看细节' : '拖动画面，仔细看看';
    find('.ln-idle small').textContent = show ? '也可以用加号放大' : '也可以点小图换位置';
  }
  showOriginal(fromOriginal);

  // 原图边缘处只限制实际视窗，继续放大时仍以原来的观察点为准。
  const limit = (value, span) => clamp(value, span / 2, 1 - span / 2);
  function position() {
    const cx = limit(x, vw / w), cy = limit(y, vh / h);
    photo.style.transform = `translate(${vw / 2 - cx * w}px, ${vh / 2 - cy * h}px)`;
    Object.assign(box.style, {
      width: vw / w * 100 + '%', height: vh / h * 100 + '%',
      left: (cx - vw / w / 2) * 100 + '%', top: (cy - vh / h / 2) * 100 + '%'
    });
  }
  function draw() {
    vw = stage.clientWidth;
    vh = stage.clientHeight;
    if (original) {
      photo.style.width = '100%';
      photo.style.height = '100%';
      photo.style.transform = 'none';
      output.value = '全图';
      less.disabled = true;
      more.disabled = false;
      return;
    }
    const scale = Math.max(vw / naturalWidth, vh / naturalHeight) * levels[step];
    w = naturalWidth * scale;
    h = naturalHeight * scale;
    photo.style.width = w + 'px';
    photo.style.height = h + 'px';
    position();
    output.value = levels[step] + '×';
    less.disabled = !fromOriginal && step === 0;
    more.disabled = step === levels.length - 1;
  }
  function move(dx, dy) {
    if (original) return;
    x = limit(limit(x, vw / w) + dx / w, vw / w);
    y = limit(limit(y, vh / h) + dy / h, vh / h);
    position();
  }
  function aim(index) {
    if (original) showOriginal(false);
    [x, y] = points[index];
    targets.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    find('#ln-clue p').textContent = points[index][3];
    draw();
  }
  targets.forEach((button, index) => { button.onclick = () => aim(index); });
  hint.onclick = () => {
    const show = clue.hidden;
    clue.hidden = !show;
    find('.ln-idle').hidden = show;
    hint.setAttribute('aria-expanded', String(show));
    find('.ln-hint span').textContent = show ? '收起线索' : '看线索';
    if (show) {
      const distances = points.map(([u, v]) => Math.hypot((u - x) * naturalWidth, (v - y) * naturalHeight));
      aim(distances.indexOf(Math.min(...distances)));
    }
  };
  less.onclick = () => {
    if (step === 0) {
      if (!clue.hidden) hint.click();
      showOriginal(true);
    } else step--;
    draw();
  };
  more.onclick = () => {
    if (original) showOriginal(false);
    else step++;
    draw();
  };
  stage.onclick = event => {
    if (!original || event.target.closest('button')) return;
    const point = imagePoint(photo, event);
    if (!point) return;
    [x, y] = point;
    showOriginal(false);
    draw();
  };
  stage.onpointerdown = event => {
    if (original || !event.isPrimary || event.button !== 0 || event.target.closest('button')) return;
    stage.setPointerCapture(event.pointerId);
    drag = event;
  };
  stage.onpointermove = event => {
    if (drag?.pointerId !== event.pointerId) return;
    move(drag.clientX - event.clientX, drag.clientY - event.clientY);
    drag = event;
  };
  stage.onlostpointercapture = () => { drag = null; };
  mini.onclick = event => {
    const rect = mini.getBoundingClientRect();
    x = (event.clientX - rect.left) / rect.width;
    y = (event.clientY - rect.top) / rect.height;
    position();
  };

  const observer = new ResizeObserver(draw);
  function close(restore) {
    observer.disconnect();
    dialog.close();
    dialog.remove();
    if (restore && trigger?.isConnected) trigger.focus({ preventScroll: true });
    onClose();
  }
  find('.ln-title button').onclick = () => close(true);
  dialog.oncancel = event => { event.preventDefault(); close(true); };
  const arrows = { ArrowLeft: [-85, 0], ArrowRight: [85, 0], ArrowUp: [0, -85], ArrowDown: [0, 85] };
  dialog.onkeydown = event => {
    event.stopPropagation();
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const delta = arrows[event.key];
    if (delta) { event.preventDefault(); move(...delta); }
    if (event.key === '+' || event.key === '=') more.click();
    if (event.key === '-') less.click();
  };
  root.append(dialog);
  dialog.showModal();
  draw();
  observer.observe(stage);
  return () => close(false);
}

export function bindLens(root) {
  let dismiss;
  function inspect(event) {
    if (dismiss || event.defaultPrevented) return;
    const button = event.target.closest('[data-lens-open]');
    const key = button ? button.dataset.lensOpen : event.target.dataset.lens;
    if (!Object.hasOwn(guides, key)) return;
    const image = root.querySelector(`img[data-lens="${key}"]`);
    if (!image?.naturalWidth) return;
    const point = button ? guides[key][2][0] : imagePoint(image, event);
    if (!point) return;
    const trigger = button || root.querySelector(`[data-lens-open="${key}"]:not([data-lens-original])`);
    dismiss = openLens(root, image, trigger, point, () => { dismiss = null; });
  }
  root.addEventListener('click', inspect);
  return () => {
    root.removeEventListener('click', inspect);
    dismiss?.();
  };
}
