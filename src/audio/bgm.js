const tracks = [
  { title: '璃月', src: './assets/audio/liyue.mp3' },
  { title: '原神 · 主题曲', src: './assets/audio/genshin-main-theme.mp3' },
];

// 播放器独立于路由容器，切换页面时保留当前曲目、进度和用户选择。
const music = new Audio();
music.preload = 'none';
music.volume = 0.5;
let index = 0;
let enabled = true;
let waitingForGesture = false;
let soundScene = false;
let foreground = null;
let error = '';
let request = 0;

const trigger = document.createElement('button');
trigger.type = 'button';
trigger.className = 'bgm-button';
trigger.setAttribute('aria-label', '背景音乐');
trigger.setAttribute('popovertarget', 'bgm-panel');
trigger.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
  <path d="M9 17V6l11-2v11M9 10l11-2"/>
  <ellipse cx="6" cy="17.5" rx="3" ry="2.5"/><ellipse cx="17" cy="15.5" rx="3" ry="2.5"/>
  <path class="bgm-slash" d="M3 3l18 18"/>
</svg><span>音乐</span>`;

const panel = document.createElement('section');
panel.id = 'bgm-panel';
panel.setAttribute('popover', 'auto');
panel.setAttribute('aria-label', '背景音乐设置');
panel.innerHTML = `
  <div class="bgm-heading"><strong>背景音乐</strong>
    <button type="button" role="switch" aria-label="背景音乐" aria-checked="${enabled}"><span></span></button>
  </div>
  <p role="status"></p>
  <label for="bgm-volume">音量 <output for="bgm-volume">50%</output></label>
  <input id="bgm-volume" type="range" min="0" max="100" value="50">`;
const toggle = panel.querySelector('button');
const volume = panel.querySelector('input');
const percent = panel.querySelector('output');
const status = panel.querySelector('p');

function paint() {
  const active = enabled && !soundScene && !foreground && !music.paused && music.readyState >= 2;
  trigger.classList.toggle('bgm-on', (active || waitingForGesture) && music.volume > 0);
  toggle.setAttribute('aria-checked', String(enabled));
  const title = tracks[index].title;
  status.textContent = error || (!enabled ? '已关闭 · ' + title
    : soundScene ? '场景音效优先，背景音乐已暂停'
    : foreground ? '正在播放录音，背景音乐已暂停'
    : music.volume === 0 ? '已静音 · ' + title
    : waitingForGesture ? '已开启，点击页面后播放'
    : active ? '正在播放 · ' + title : '正在加载 · ' + title);
  trigger.title = '背景音乐 · ' + status.textContent;
  percent.textContent = volume.value + '%';
  volume.setAttribute('aria-valuetext', percent.textContent);
}

function syncPlayback() {
  waitingForGesture = false;
  if (!enabled || soundScene || foreground) {
    request++;
    music.pause();
  } else if (music.paused) {
    const id = ++request;
    if (!music.src || music.error) music.src = tracks[index].src;
    music.play().catch(problem => {
      if (id !== request) return;
      if (problem.name === 'NotAllowedError') {
        waitingForGesture = true;
      } else {
        enabled = false;
        error = '音乐加载失败，请重新开启';
      }
      paint();
    });
  }
  paint();
}

// 浏览器拦截有声自动播放时保留开关选择，在主站或同源食桌的首次操作中重试。
function listenForActivation(doc) {
  function resume(event) {
    if (waitingForGesture && event.isTrusted && !toggle.contains(event.target)) syncPlayback();
  }
  doc.addEventListener('click', resume, true);
  doc.addEventListener('keydown', resume, true);
}
listenForActivation(document);

music.addEventListener('playing', paint);
music.addEventListener('error', () => {
  if (!enabled) return;
  enabled = false;
  error = '音乐加载失败，请重新开启';
  syncPlayback();
});
music.addEventListener('ended', () => {
  index = (index + 1) % tracks.length;
  music.src = tracks[index].src;
  syncPlayback();
});
toggle.addEventListener('click', () => {
  enabled = !enabled;
  error = '';
  syncPlayback();
});
volume.addEventListener('input', () => {
  music.volume = volume.valueAsNumber / 100;
  paint();
});

// “我的探索”的原声对比使用独立音频节点，和页面里的录音共用让声规则。
export function watchPlayback(target) {
  function update(event) {
    const audio = event.target;
    if (!(audio instanceof HTMLAudioElement)) return;
    if (event.type === 'play' && !audio.paused) foreground = audio;
    else if (audio === foreground && (audio.paused || audio.error)) foreground = null;
    else return;
    syncPlayback();
  }
  for (const name of ['play', 'pause', 'ended', 'error']) target.addEventListener(name, update, true);
}
watchPlayback(document);

function placePanel() {
  if (!panel.matches(':popover-open')) return;
  const box = trigger.getBoundingClientRect();
  panel.style.left = Math.max(10, Math.min(box.right - panel.offsetWidth, innerWidth - panel.offsetWidth - 10)) + 'px';
  panel.style.top = Math.max(10, Math.min(box.bottom + 8, innerHeight - panel.offsetHeight - 10)) + 'px';
}
// 先收起音乐面板，避免地点探索页同时处理退出键。
window.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !panel.matches(':popover-open')) return;
  event.preventDefault();
  event.stopPropagation();
  panel.hidePopover();
  trigger.focus({ preventScroll: true });
}, true);
panel.addEventListener('toggle', placePanel);
window.addEventListener('resize', placePanel);

// 每个沉浸式页面有自己的顶栏，只移动入口，避免创建多个播放器。
export function syncMusic(app) {
  if (panel.matches(':popover-open')) panel.hidePopover();
  foreground?.pause();
  foreground = null;
  soundScene = !!app.querySelector('.workshop-frame, [data-audio-player], [data-rec]');
  const atlas = app.querySelector('dialog.guide-atlas');
  const full = app.querySelector('[data-fullscreen]');
  const table = app.querySelector('.food-quiz-frame');
  if (table) {
    // 同源食桌每次换幕都会重建工具栏。按钮和弹层须在同一文档内，音频仍由主站播放。
    trigger.classList.add('journey-slip');
    table.addEventListener('food-toolbar', mountTableMusic);
  } else {
    if (atlas) atlas.append(trigger);
    else if (full) full.before(trigger);
    else document.querySelector('.lh-right').prepend(trigger);
    (atlas || document.body).append(panel);
  }
  syncPlayback();
  if (table) return () => {
    // 在内嵌文档销毁前取回控件，避免浏览器一并清除开关和滑块的事件监听。
    table.removeEventListener('food-toolbar', mountTableMusic);
    document.adoptNode(trigger);
    document.adoptNode(panel);
    trigger.classList.remove('journey-slip');
  };
}

function mountTableMusic({ detail }) {
  if (trigger.ownerDocument !== detail.ownerDocument) listenForActivation(detail.ownerDocument);
  detail.append(trigger, panel);
}
