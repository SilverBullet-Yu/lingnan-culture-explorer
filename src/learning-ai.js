import './styles/learning-ai.css';
import { topics, guideTopic } from './learning-context.js';
import { architectureRouteId } from './route-links.js';
import { state } from './store.js';

function element(tag, text, style) {
  const node = document.createElement(tag);
  if (style) node.className = style;
  node.textContent = text;
  return node;
}

function portrait(full = false) {
  const image = document.createElement('img');
  // 按钮会移动到工坊和食桌的独立文档，先以主站地址解析图片。
  const path = full ? '/assets/ai-guide/xiaofan.svg' : '/assets/ai-guide/xiaofan-avatar.svg';
  image.src = new URL(path, document.baseURI).href;
  image.alt = '';
  image.className = 'ai-portrait';
  image.width = 23;
  image.height = full ? 26 : 23;
  return image;
}

function showReply(box, data, review) {
  if (data.uncovered) {
    box.textContent = '在本站资料里没有找到相关内容。试着加上你观察到的细节。';
    return;
  }
  box.replaceChildren(
    element('h3', review ? '读完你的手记' : 'AI 解答'),
    element('p', data.comment),
    element('h3', review ? '再看一处细节' : '想一想'),
    element('p', data.next),
  );
  const evidence = element('details', '');
  evidence.append(element('summary', '核对课程资料 · ' + data.sources.length + ' 条'));
  for (const source of data.sources) {
    const title = element('b', source.title);
    if (source.url?.startsWith('https://')) {
      const link = element('a', source.title + ' ↗');
      link.href = source.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      title.replaceChildren(link);
    }
    evidence.append(title, element('p', source.text));
    for (const ref of source.links || []) {
      if (!ref.url.startsWith('https://')) continue;
      const link = element('a', ref.title + ' ↗');
      link.href = ref.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      evidence.append(link, element('br', ''));
    }
  }
  box.append(evidence);
}

// 每次只读取当前一条笔记的可见草稿，点评与保存、过关逻辑分开。
export function bindReviews(app, open = openAssistant) {
  for (const action of app.querySelectorAll('[data-note],[data-note-edit],[data-note-save],[data-arch-compare-submit]')) {
    const {note, noteEdit, noteSave} = action.dataset;
    const id = note || noteEdit || noteSave || architectureRouteId;
    if (!topics.has(id) || action.nextElementSibling?.matches('[data-ai-review]')) continue;
    const button = element('button', 'AI 点评', 'ai-review');
    button.prepend(portrait());
    button.type = 'button';
    button.dataset.aiReview = id;
    button.setAttribute('aria-haspopup', 'dialog');
    button.onclick = () => {
      const editor = noteEdit ? null : app.querySelector(note ? '#note-text' : noteSave ? '#edit-note-text' : '#gz-compare-text');
      open(id, editor?.value ?? state.notes[id]?.text ?? '', editor);
    };
    action.after(button);
  }
}

function openAssistant(topic, draft, returnFocus) {
  const review = draft !== undefined;
  const [title, sample] = topics.get(topic);
  const dialog = element('dialog', '', 'learning-ai');
  dialog.setAttribute('aria-labelledby', 'ai-heading');
  dialog.innerHTML = `
    <div class="ai-head"><div><small></small><h2 id="ai-heading">小帆 · ${review ? 'AI 学习点评' : 'AI 文化向导'}</h2></div>
      <button type="button" aria-label="关闭" data-close>×</button></div>
    <form>
      <label for="ai-text">${review ? '本次点评的文字' : '想了解什么？'}</label>
      <textarea id="ai-text" required rows="3" maxlength="300" placeholder="写下你在这里发现的问题…"></textarea>
      <p class="ai-consent">确认发送后，AI 向导会收到上方文字和相关课程资料。请勿填写个人信息。AI 回复仅供参考，不计入成绩。</p>
      <button class="ai-send">${review ? '发送并获取点评' : '发送问题'}</button>
    </form>
    <section role="status" aria-live="polite"></section>`;
  dialog.querySelector('.ai-head').prepend(portrait(topic === 'home'));
  dialog.querySelector('small').textContent = '岭南游纪　/　' + title;
  const form = dialog.querySelector('form');
  const input = form.querySelector('textarea');
  const send = form.querySelector('.ai-send');
  const box = dialog.querySelector('section');
  const close = dialog.querySelector('[data-close]');
  close.onclick = () => dialog.close();
  const controller = new AbortController();
  dialog.onclose = () => {
    controller.abort();
    dialog.remove();
    if (returnFocus?.isConnected) returnFocus.focus();
  };
  if (review) {
    dialog.dataset.review = topic;
    input.readOnly = true;
    input.value = draft.trim();
    input.placeholder = '请先写下你观察到的细节。';
    send.disabled = !input.value || input.value.length > 2000;
    if (send.disabled) box.textContent = '请返回填写 1 至 2000 字的手记。';
    const back = element('button', returnFocus ? '返回修改' : '返回笔记', 'ai-back');
    back.onclick = () => dialog.close();
    dialog.append(back);
  } else {
    const example = element('button', sample, 'ai-sample');
    example.type = 'button';
    example.onclick = () => { input.value = sample; box.replaceChildren(); input.focus(); };
    input.after(example);
    input.autofocus = true;
  }
  bindRequest({ form, input, send, box, controller, topic, review });
  document.body.append(dialog);
  dialog.showModal();
}

function bindRequest({ form, input, send, box, controller, topic, review }) {
  const label = send.textContent;
  const samples = form.closest('dialog, .qa-card').querySelectorAll('.ai-sample, [data-qa-suggest]');
  input.oninput = () => { box.replaceChildren(); };
  form.onsubmit = async event => {
    event.preventDefault();
    const text = input.value.trim();
    if (send.disabled) return;
    if (!text) { box.textContent = '请先输入一个问题。'; return; }
    send.disabled = true;
    input.readOnly = true;
    samples.forEach(button => { button.disabled = true; });
    send.textContent = review ? '正在阅读手记…' : '正在查阅资料…';
    box.replaceChildren();
    try {
      const reply = await fetch('/api/learning-ai', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ mode: review ? 'review' : 'guide', topic, text }),
      });
      const data = await reply.json();
      if (reply.ok) showReply(box, data, review);
      else box.textContent = reply.status === 503 ? 'AI 向导暂时无法使用，请稍后再试。' : data.error;
    } catch {
      if (!controller.signal.aborted) box.textContent = '未能连接学习服务，请检查网络后重试。';
    } finally {
      send.disabled = false;
      send.textContent = label;
      samples.forEach(button => { button.disabled = false; });
      input.readOnly = review;
      if (!controller.signal.aborted) box.scrollIntoView({ block: 'nearest' });
    }
  };
}

// 入口跟随页面已有的手记或工具栏，弹窗与请求仍由主站管理。
function mountGuide(app, topic) {
  const card = app.querySelector('#qa-card');
  if (card) {
    card.querySelector('h2').replaceChildren(portrait(), '有疑问？问问小帆');
    const controller = new AbortController();
    const form = card.querySelector('form');
    const input = form.querySelector('input');
    const box = card.querySelector('#qa-result');
    const send = form.querySelector('button');
    bindRequest({ form, input, send, box, controller, topic, review: false });
    // 常见问题直接展示课程答案，只有提交表单才发送给 AI。
    for (const button of card.querySelectorAll('[data-qa-suggest]')) {
      const entry = state.data.qa.find(q => q.scene_id === topic && q.question === button.dataset.qaSuggest);
      button.onclick = () => {
        input.value = entry.question;
        box.replaceChildren(element('b', '课程解答'), element('p', entry.answer));
      };
    }
    return () => controller.abort();
  }
  const guide = element('button', 'AI 向导', 'ai-guide');
  guide.prepend(portrait());
  guide.type = 'button';
  guide.setAttribute('aria-haspopup', 'dialog');
  guide.onclick = () => openAssistant(topic, undefined, guide);

  if (topic === 'home') {
    app.querySelector('.immersive-home .n-tools').prepend(guide);
    return;
  }
  const workshop = app.querySelector('.workshop-frame');
  const table = app.querySelector('.food-quiz-frame');
  if (workshop || table) {
    guide.classList.add('journey-slip');
    const events = new AbortController();
    const { signal } = events;
    workshop?.addEventListener('load', () => {
      workshop.contentDocument.querySelector('.knowledge-launch')?.before(guide);
    }, { signal });
    // 食桌换幕时重建工具栏，计时局内不提供向导。
    table?.addEventListener('food-toolbar', ({ detail }) => {
      if (!detail.closest('.playing')) detail.append(guide);
    }, { signal });
    return () => events.abort();
  }

  const close = app.querySelector('.station-book [data-gz-fold]');
  if (close) close.before(guide);
  else app.querySelector('.gz-explore .book-end, .guide-book .regions-left > .regions-kicker, .trip-bar')?.append(guide);
}

export function mountLearningAI(app, path) {
  const topic = guideTopic(path);
  const releaseGuide = topics.has(topic) ? mountGuide(app, topic) : null;
  bindReviews(app);
  return () => {
    releaseGuide?.();
    document.querySelector('dialog.learning-ai[open]')?.close();
  };
}
