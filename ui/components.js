// 田野手记 UI。只创建 DOM，不绑定应用路由、不访问业务数据。
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function url(value) {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw || !['http:', 'https:'].includes(new URL(raw, document.baseURI).protocol)) {
    throw new TypeError('请使用有效的 HTTP(S)、站内路径或锚点');
  }
  return raw;
}

export function action({ label, href, variant = 'primary', disabled = false }) {
  if (!['primary', 'secondary', 'text'].includes(variant)) throw new TypeError('未知的操作样式');
  if (disabled && href != null) throw new TypeError('禁用态请用按钮，不用链接');
  const node = element(href == null ? 'button' : 'a', 'ln-ui-action ln-ui-action--' + variant, label);
  if (href != null) node.href = url(href);
  else { node.type = 'button'; node.disabled = disabled; }
  return node;
}

export function choiceGroup({ label, items, selected = items[0]?.id, controls, onChange }) {
  const group = element('div', 'ln-ui-choices');
  const ids = new Set(items.map(item => item.id));
  if (!items.length || ids.size !== items.length || !ids.has(selected)) throw new TypeError('选择行需要唯一 ID 和有效初始项');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', label);
  function update() {
    items.forEach((item, i) => buttons[i].setAttribute('aria-pressed', String(item.id === selected)));
  }
  const buttons = items.map(item => {
    const button = element('button', 'ln-ui-choice');
    button.type = 'button';
    if (controls) button.setAttribute('aria-controls', controls);
    const mark = element('i', 'ln-ui-choice-mark', item.mark);
    const text = element('span', 'ln-ui-choice-copy');
    const arrow = element('span', 'ln-ui-choice-arrow', '›');
    mark.setAttribute('aria-hidden', 'true');
    arrow.setAttribute('aria-hidden', 'true');
    text.append(element('b', '', item.title), element('small', '', item.description));
    button.append(mark, text, arrow);
    button.addEventListener('click', () => {
      if (selected === item.id) return;
      selected = item.id;
      update();
      onChange?.(selected);
    });
    return button;
  });
  update();
  group.append(...buttons);
  return group;
}

export function folio({ title, kicker, meta, level = 3 }) {
  if (![2, 3, 4, 5, 6].includes(level)) throw new TypeError('纸页标题级别须在 2–6 之间');
  const node = element('article', 'ln-ui-folio');
  if (kicker || meta) {
    const header = element('div', 'ln-ui-folio-meta');
    header.append(element('b', '', kicker), element('span', '', meta));
    node.append(header);
  }
  node.append(element('h' + level, 'ln-ui-folio-title', title));
  return node;
}

export function photo({ src, alt, caption, contain = false }) {
  if (typeof alt !== 'string' || !alt.trim()) throw new TypeError('观察照片需要替代文字');
  const node = element('figure', contain ? 'ln-ui-photo ln-ui-photo--contain' : 'ln-ui-photo');
  const img = element('img');
  img.alt = alt;
  img.src = url(src);
  node.append(img);
  if (caption) node.append(element('figcaption', '', caption));
  return node;
}

export function disclosure({ label }) {
  const node = element('details', 'ln-ui-disclosure');
  const summary = element('summary', '', label);
  const content = element('div', 'ln-ui-disclosure-body');
  node.append(summary, content);
  node.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !node.open) return;
    event.preventDefault();
    event.stopPropagation();
    node.open = false;
    summary.focus();
  });
  return { node, content };
}

export function feedback({ label, tone = 'info', title, message, urgent = false }) {
  if (!['info', 'success', 'warning', 'error'].includes(tone)) throw new TypeError('未知的反馈状态');
  const node = element('div', 'ln-ui-feedback');
  node.dataset.tone = tone;
  if (label) node.setAttribute('aria-label', label);
  if (label || urgent) node.setAttribute('role', urgent ? 'alert' : 'status');
  if (title) node.append(element('b', '', title));
  if (message) node.append(element('p', '', message));
  return node;
}

export function progress({ label, value, max }) {
  if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0 || value < 0 || value > max) {
    throw new RangeError('进度应在 0 与有效总量之间');
  }
  const node = element('div', 'ln-ui-progress');
  const caption = element('div', 'ln-ui-progress-label');
  const bar = element('progress');
  bar.max = max;
  bar.value = value;
  bar.setAttribute('aria-label', label);
  caption.append(element('span', '', label), element('b', '', value + ' / ' + max));
  node.append(caption, bar);
  return node;
}

export function noteField({ label, placeholder = '', value = '' }) {
  const node = element('label', 'ln-ui-note');
  const input = element('textarea');
  input.placeholder = placeholder;
  input.value = value;
  node.append(element('b', '', label), input);
  return { node, input };
}
